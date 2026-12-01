import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_MAPS = [
  'neon_nexus',
  'solar_spire',
  'glacier_outpost',
  'crimson_foundry',
  'emerald_vault',
  'obsidian_citadel',
  'skyline_helipad',
  'circuit_grid',
  'canyon_reactor',
  'zenith_temple',
  'toxic_refinery',
] as const;
const VALID_MODES = ['zone_control', 'arena_brawl'] as const;
const VALID_DIFFICULTIES = ['easy', 'normal', 'hard'] as const;

interface PeerTransform {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  weapon: string;
  characterSkin: string;
  sliding: boolean;
  reloading: boolean;
  alive: boolean;
  health: number;
  maxHealth: number;
  shield: number;
}

interface ServerPeer {
  id: string;
  ws: WebSocket;
  name: string;
  weapon: string;
  characterSkin: string;
  color: string;
  ready: boolean;
  votedMap: string | null;
  transform: PeerTransform;
  kills: number;
  deaths: number;
  score: number;
  damageDealt: number;
  respawnAt: number;
  lastHitSentAt: number;
}

interface ServerRoom {
  roomCode: string;
  hostId: string;
  phase: 'waiting' | 'playing';
  mode: string;
  difficulty: string;
  mapId: string;
  durationSeconds: number;
  totalSlots: number;
  waitRemaining: number;
  candidateMaps: string[];
  peers: Map<string, ServerPeer>;
  matchEndsAt: number;
  waitTimer: ReturnType<typeof setInterval> | null;
  createdAt: number;
}

const PEER_COLORS = [
  '#06b6d4',
  '#38bdf8',
  '#34d399',
  '#a855f7',
  '#f43f5e',
  '#fbbf24',
  '#f97316',
  '#ec4899',
];

const rooms = new Map<string, ServerRoom>();

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'OPERATOR';
  const cleaned = raw.replace(/[^a-zA-Z0-9_\- ]/g, '').trim().slice(0, 16);
  return cleaned.length >= 2 ? cleaned.toUpperCase() : 'OPERATOR';
}

function sanitizeRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^a-zA-Z0-9\-]/g, '').toUpperCase().slice(0, 12);
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function sanitizeMap(raw: unknown, fallback = 'neon_nexus'): string {
  if (typeof raw === 'string' && (VALID_MAPS as readonly string[]).includes(raw)) {
    return raw;
  }
  return fallback;
}

function sanitizeMode(raw: unknown, fallback = 'zone_control'): string {
  if (typeof raw === 'string' && (VALID_MODES as readonly string[]).includes(raw)) {
    return raw;
  }
  return fallback;
}

function sanitizeDifficulty(raw: unknown, fallback = 'normal'): string {
  if (typeof raw === 'string' && (VALID_DIFFICULTIES as readonly string[]).includes(raw)) {
    return raw;
  }
  return fallback;
}

function sanitizeStr(raw: unknown, maxLen: number, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-#]/g, '').slice(0, maxLen);
  return cleaned || fallback;
}

function rollCandidateMaps(preferredMap?: string): string[] {
  const pool = [...VALID_MAPS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  if (preferredMap && (VALID_MAPS as readonly string[]).includes(preferredMap)) {
    const others = pool.filter((m) => m !== preferredMap);
    return [preferredMap, ...others].slice(0, 3);
  }
  return pool.slice(0, 3);
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 20; attempt++) {
    const code = `SL-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!rooms.has(code)) return code;
  }
  return `SL-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function sendTo(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: ServerRoom, payload: Record<string, unknown>, excludePeerId?: string) {
  const serialized = JSON.stringify(payload);
  for (const peer of room.peers.values()) {
    if (excludePeerId && peer.id === excludePeerId) continue;
    if (peer.ws.readyState === WebSocket.OPEN) {
      peer.ws.send(serialized);
    }
  }
}

function serializeLobbyState(room: ServerRoom) {
  const peers = Array.from(room.peers.values()).map((p, idx) => ({
    id: p.id,
    name: p.name,
    weapon: p.weapon,
    characterSkin: p.characterSkin,
    color: p.color,
    ready: p.ready,
    votedMap: p.votedMap,
    isHost: p.id === room.hostId,
    slotIndex: idx,
  }));

  return {
    type: 'lobby_state',
    roomCode: room.roomCode,
    hostId: room.hostId,
    phase: room.phase,
    mode: room.mode,
    difficulty: room.difficulty,
    mapId: room.mapId,
    durationSeconds: room.durationSeconds,
    totalSlots: room.totalSlots,
    waitRemaining: room.waitRemaining,
    candidateMaps: room.candidateMaps,
    peers,
  };
}

function computeWinningMap(room: ServerRoom): string {
  const counts = new Map<string, number>();
  for (const m of room.candidateMaps) counts.set(m, 0);
  let hostVote: string | null = null;
  for (const peer of room.peers.values()) {
    if (peer.votedMap && counts.has(peer.votedMap)) {
      counts.set(peer.votedMap, (counts.get(peer.votedMap) ?? 0) + 1);
      if (peer.id === room.hostId) hostVote = peer.votedMap;
    }
  }
  let bestMap = room.candidateMaps[0] || room.mapId;
  let bestVotes = -1;
  for (const [m, count] of counts.entries()) {
    if (count > bestVotes || (count === bestVotes && m === hostVote)) {
      bestVotes = count;
      bestMap = m;
    }
  }
  if (bestVotes <= 0 && hostVote) return hostVote;
  return bestMap;
}

function launchRoomMatch(room: ServerRoom) {
  if (room.phase === 'playing') return;
  if (room.waitTimer) {
    clearInterval(room.waitTimer);
    room.waitTimer = null;
  }
  room.phase = 'playing';
  const winningMap = computeWinningMap(room);
  room.mapId = winningMap;
  room.matchEndsAt = Date.now() + room.durationSeconds * 1000;

  for (const peer of room.peers.values()) {
    peer.kills = 0;
    peer.deaths = 0;
    peer.score = 0;
    peer.damageDealt = 0;
    peer.respawnAt = 0;
    peer.transform.health = 100;
    peer.transform.maxHealth = 100;
    peer.transform.shield = 0;
    peer.transform.alive = true;
  }

  broadcastRoom(room, {
    type: 'match_start',
    roomCode: room.roomCode,
    hostId: room.hostId,
    winningMap,
    mode: room.mode,
    difficulty: room.difficulty,
    durationSeconds: room.durationSeconds,
    totalSlots: room.totalSlots,
    peers: Array.from(room.peers.values()).map((p) => ({
      id: p.id,
      name: p.name,
      weapon: p.weapon,
      characterSkin: p.characterSkin,
      color: p.color,
      isHost: p.id === room.hostId,
    })),
  });
}

function startRoomCountdown(room: ServerRoom) {
  if (room.waitTimer) clearInterval(room.waitTimer);
  room.waitTimer = setInterval(() => {
    if (room.phase !== 'waiting') {
      if (room.waitTimer) {
        clearInterval(room.waitTimer);
        room.waitTimer = null;
      }
      return;
    }
    if (room.peers.size === 0) {
      if (room.waitTimer) {
        clearInterval(room.waitTimer);
        room.waitTimer = null;
      }
      rooms.delete(room.roomCode);
      return;
    }
    room.waitRemaining = Math.max(0, room.waitRemaining - 1);
    broadcastRoom(room, serializeLobbyState(room));
    if (room.waitRemaining <= 0) {
      launchRoomMatch(room);
    }
  }, 1000);
}

function leaveCurrentRoom(peerId: string, currentRoomCode: string | null): null {
  if (!currentRoomCode) return null;
  const room = rooms.get(currentRoomCode);
  if (!room) return null;
  room.peers.delete(peerId);

  if (room.peers.size === 0) {
    if (room.waitTimer) {
      clearInterval(room.waitTimer);
      room.waitTimer = null;
    }
    rooms.delete(currentRoomCode);
    return null;
  }

  if (room.hostId === peerId) {
    const nextHost = room.peers.values().next().value as ServerPeer | undefined;
    if (nextHost) {
      room.hostId = nextHost.id;
    }
  }

  broadcastRoom(room, {
    type: 'peer_left',
    peerId,
    hostId: room.hostId,
  });

  if (room.phase === 'waiting') {
    broadcastRoom(room, serializeLobbyState(room));
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/rooms', (_req, res) => {
    const list: Array<{
      roomCode: string;
      hostName: string;
      mode: string;
      difficulty: string;
      mapId: string;
      playerCount: number;
      totalSlots: number;
      phase: string;
      waitRemaining: number;
    }> = [];

    for (const room of rooms.values()) {
      if (room.peers.size === 0 || room.peers.size >= room.totalSlots) continue;
      const host = room.peers.get(room.hostId);
      list.push({
        roomCode: room.roomCode,
        hostName: host?.name ?? 'OPERATOR',
        mode: room.mode,
        difficulty: room.difficulty,
        mapId: room.mapId,
        playerCount: room.peers.size,
        totalSlots: room.totalSlots,
        phase: room.phase,
        waitRemaining: room.waitRemaining,
      });
    }
    list.sort((a, b) => b.playerCount - a.playerCount);
    res.json({ rooms: list.slice(0, 12) });
  });

  if (IS_PROD) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });

  server.on('upgrade', (req, socket, head) => {
    const urlPath = (req.url || '').split('?')[0];
    if (urlPath !== '/ws') {
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', (ws) => {
    const peerId = `u_${Math.random().toString(36).slice(2, 10)}`;
    let currentRoomCode: string | null = null;

    sendTo(ws, { type: 'welcome', peerId });

    ws.on('message', (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawBuf.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      const msgType = typeof msg.type === 'string' ? msg.type : '';

      if (msgType === 'create_room' || msgType === 'join_room' || msgType === 'quickplay') {
        currentRoomCode = leaveCurrentRoom(peerId, currentRoomCode);

        const playerName = sanitizeName(msg.name);
        const weapon = sanitizeStr(msg.weapon, 32, 'pulse_smg');
        const characterSkin = sanitizeStr(msg.characterSkin, 32, 'vanguard_cobalt');

        let room: ServerRoom | undefined;

        if (msgType === 'join_room') {
          const requestedCode = sanitizeRoomCode(msg.roomCode);
          room = rooms.get(requestedCode);
          if (!room) {
            sendTo(ws, { type: 'room_error', message: `Room "${requestedCode}" not found.` });
            return;
          }
          if (room.peers.size >= room.totalSlots) {
            sendTo(ws, { type: 'room_error', message: `Room "${requestedCode}" is full.` });
            return;
          }
        } else if (msgType === 'quickplay') {
          // Find an open waiting room first, or open playing room with space
          for (const candidate of rooms.values()) {
            if (candidate.phase === 'waiting' && candidate.peers.size < candidate.totalSlots) {
              room = candidate;
              break;
            }
          }
          if (!room) {
            for (const candidate of rooms.values()) {
              if (candidate.peers.size < candidate.totalSlots) {
                room = candidate;
                break;
              }
            }
          }
        }

        if (!room) {
          const code = generateRoomCode();
          const mapId = sanitizeMap(msg.mapId, 'neon_nexus');
          room = {
            roomCode: code,
            hostId: peerId,
            phase: 'waiting',
            mode: sanitizeMode(msg.mode, 'zone_control'),
            difficulty: sanitizeDifficulty(msg.difficulty, 'normal'),
            mapId,
            durationSeconds: clampNum(msg.durationSeconds, 60, 600, 150),
            totalSlots: Math.round(clampNum(msg.totalSlots, 2, 8, 6)),
            waitRemaining: 14,
            candidateMaps: rollCandidateMaps(mapId),
            peers: new Map(),
            matchEndsAt: 0,
            waitTimer: null,
            createdAt: Date.now(),
          };
          rooms.set(code, room);
          startRoomCountdown(room);
        }

        const color = PEER_COLORS[room.peers.size % PEER_COLORS.length];
        const peer: ServerPeer = {
          id: peerId,
          ws,
          name: playerName,
          weapon,
          characterSkin,
          color,
          ready: true,
          votedMap: null,
          transform: {
            x: 0,
            y: 0,
            z: 0,
            vx: 0,
            vy: 0,
            vz: 0,
            yaw: 0,
            pitch: 0,
            weapon,
            characterSkin,
            sliding: false,
            reloading: false,
            alive: true,
            health: 100,
            maxHealth: 100,
            shield: 0,
          },
          kills: 0,
          deaths: 0,
          score: 0,
          damageDealt: 0,
          respawnAt: 0,
          lastHitSentAt: 0,
        };

        room.peers.set(peerId, peer);
        currentRoomCode = room.roomCode;

        if (room.phase === 'waiting') {
          broadcastRoom(room, serializeLobbyState(room));
        } else {
          // Join active match immediately!
          sendTo(ws, {
            type: 'match_start',
            roomCode: room.roomCode,
            hostId: room.hostId,
            winningMap: room.mapId,
            mode: room.mode,
            difficulty: room.difficulty,
            durationSeconds: Math.max(
              20,
              Math.round((room.matchEndsAt - Date.now()) / 1000) || room.durationSeconds
            ),
            totalSlots: room.totalSlots,
            peers: Array.from(room.peers.values()).map((p) => ({
              id: p.id,
              name: p.name,
              weapon: p.weapon,
              characterSkin: p.characterSkin,
              color: p.color,
              isHost: p.id === room.hostId,
            })),
          });
          broadcastRoom(
            room,
            {
              type: 'peer_joined_match',
              peer: {
                id: peer.id,
                name: peer.name,
                weapon: peer.weapon,
                characterSkin: peer.characterSkin,
                color: peer.color,
                isHost: false,
              },
            },
            peerId
          );
        }
        return;
      }

      if (!currentRoomCode) return;
      const room = rooms.get(currentRoomCode);
      if (!room) return;
      const sender = room.peers.get(peerId);
      if (!sender) return;

      switch (msgType) {
        case 'leave_room': {
          currentRoomCode = leaveCurrentRoom(peerId, currentRoomCode);
          break;
        }
        case 'update_meta': {
          sender.name = sanitizeName(msg.name);
          sender.weapon = sanitizeStr(msg.weapon, 32, sender.weapon);
          sender.characterSkin = sanitizeStr(msg.characterSkin, 32, sender.characterSkin);
          if (typeof msg.ready === 'boolean') sender.ready = msg.ready;
          if (sender.id === room.hostId && room.phase === 'waiting') {
            if (msg.mode) room.mode = sanitizeMode(msg.mode, room.mode);
            if (msg.difficulty) room.difficulty = sanitizeDifficulty(msg.difficulty, room.difficulty);
            if (msg.totalSlots !== undefined) {
              room.totalSlots = Math.round(clampNum(msg.totalSlots, 2, 8, room.totalSlots));
            }
            if (msg.durationSeconds !== undefined) {
              room.durationSeconds = clampNum(msg.durationSeconds, 60, 600, room.durationSeconds);
            }
          }
          if (room.phase === 'waiting') {
            broadcastRoom(room, serializeLobbyState(room));
          }
          break;
        }
        case 'vote_map': {
          if (room.phase !== 'waiting') break;
          const mapId = sanitizeMap(msg.mapId, '');
          if (mapId && room.candidateMaps.includes(mapId)) {
            sender.votedMap = mapId;
            broadcastRoom(room, serializeLobbyState(room));
          }
          break;
        }
        case 'reroll_maps': {
          if (room.phase !== 'waiting' || sender.id !== room.hostId) break;
          room.candidateMaps = rollCandidateMaps();
          for (const p of room.peers.values()) p.votedMap = null;
          broadcastRoom(room, serializeLobbyState(room));
          break;
        }
        case 'launch_match': {
          if (room.phase !== 'waiting') break;
          if (sender.id === room.hostId || room.peers.size === 1) {
            launchRoomMatch(room);
          }
          break;
        }
        case 'player_state': {
          if (room.phase !== 'playing') break;
          const t = sender.transform;
          t.x = clampNum(msg.x, -400, 400, t.x);
          t.y = clampNum(msg.y, -40, 200, t.y);
          t.z = clampNum(msg.z, -400, 400, t.z);
          t.vx = clampNum(msg.vx, -120, 120, 0);
          t.vy = clampNum(msg.vy, -120, 120, 0);
          t.vz = clampNum(msg.vz, -120, 120, 0);
          t.yaw = clampNum(msg.yaw, -100, 100, t.yaw);
          t.pitch = clampNum(msg.pitch, -2, 2, t.pitch);
          t.weapon = sanitizeStr(msg.weapon, 32, t.weapon);
          t.characterSkin = sanitizeStr(msg.characterSkin, 32, t.characterSkin);
          t.sliding = Boolean(msg.sliding);
          t.reloading = Boolean(msg.reloading);

          const clientAlive = Boolean(msg.alive);
          if (clientAlive && !t.alive && Date.now() >= sender.respawnAt) {
            t.alive = true;
            t.health = clampNum(msg.health, 1, 200, 100);
          } else if (!clientAlive) {
            t.alive = false;
            t.health = 0;
          } else if (t.alive) {
            t.health = Math.min(t.health, clampNum(msg.health, 0, 200, t.health));
            if (msg.heal === true) {
              t.health = clampNum(msg.health, 1, 200, t.health);
            }
          }
          t.maxHealth = clampNum(msg.maxHealth, 50, 200, 100);
          t.shield = clampNum(msg.shield, 0, 200, t.shield);

          broadcastRoom(
            room,
            {
              type: 'remote_player_state',
              peerId: sender.id,
              name: sender.name,
              color: sender.color,
              kills: sender.kills,
              deaths: sender.deaths,
              score: sender.score,
              damageDealt: sender.damageDealt,
              ...t,
            },
            peerId
          );
          break;
        }
        case 'player_fire': {
          if (room.phase !== 'playing') break;
          broadcastRoom(
            room,
            {
              type: 'remote_player_fire',
              peerId: sender.id,
              weapon: sanitizeStr(msg.weapon, 32, sender.weapon),
              tracerColor: sanitizeStr(msg.tracerColor, 16, '#38bdf8'),
              sx: clampNum(msg.sx, -400, 400, sender.transform.x),
              sy: clampNum(msg.sy, -40, 200, sender.transform.y + 1.4),
              sz: clampNum(msg.sz, -400, 400, sender.transform.z),
              ex: clampNum(msg.ex, -500, 500, sender.transform.x),
              ey: clampNum(msg.ey, -50, 250, sender.transform.y + 1.4),
              ez: clampNum(msg.ez, -500, 500, sender.transform.z),
            },
            peerId
          );
          break;
        }
        case 'player_hit': {
          if (room.phase !== 'playing') break;
          const now = Date.now();
          if (now - sender.lastHitSentAt < 25) break;
          sender.lastHitSentAt = now;

          const targetId = typeof msg.targetId === 'string' ? msg.targetId : '';
          const target = room.peers.get(targetId);
          if (!target || target.id === sender.id || !target.transform.alive) break;

          const damage = Math.round(clampNum(msg.damage, 1, 350, 20));
          const headshot = Boolean(msg.headshot);
          const weaponName = sanitizeStr(msg.weaponName, 32, 'Rifle');
          const weaponId = sanitizeStr(msg.weaponId, 32, sender.weapon);

          let remaining = damage;
          let shielded = false;
          if (target.transform.shield > 0) {
            shielded = true;
            const absorbed = Math.min(target.transform.shield, remaining);
            target.transform.shield -= absorbed;
            remaining -= absorbed;
          }
          target.transform.health = Math.max(0, target.transform.health - remaining);
          sender.damageDealt += damage;

          const killed = target.transform.health <= 0;
          if (killed) {
            target.transform.alive = false;
            target.respawnAt = now + 1800;
            target.deaths += 1;
            sender.kills += 1;
            sender.score += 100 + (headshot ? 25 : 0);
          }

          sendTo(target.ws, {
            type: 'incoming_damage',
            attackerId: sender.id,
            attackerName: sender.name,
            attackerX: sender.transform.x,
            attackerY: sender.transform.y,
            attackerZ: sender.transform.z,
            damage,
            headshot,
            weaponName,
            weaponId,
            killed,
            remainingHealth: target.transform.health,
            remainingShield: target.transform.shield,
          });

          sendTo(sender.ws, {
            type: 'hit_confirmed',
            targetId: target.id,
            targetName: target.name,
            damage,
            headshot,
            shielded,
            killed,
            weaponName,
            weaponId,
          });

          if (killed) {
            broadcastRoom(room, {
              type: 'remote_kill_event',
              killerId: sender.id,
              killerName: sender.name,
              victimId: target.id,
              victimName: target.name,
              weaponName,
              weaponId,
              headshot,
            });
          }
          break;
        }
        case 'bots_state': {
          if (room.phase !== 'playing' || sender.id !== room.hostId) break;
          if (!Array.isArray(msg.bots)) break;
          broadcastRoom(
            room,
            {
              type: 'remote_bots_state',
              bots: msg.bots.slice(0, 10),
              zone: msg.zone && typeof msg.zone === 'object' ? msg.zone : undefined,
            },
            peerId
          );
          break;
        }
        case 'bot_hit': {
          if (room.phase !== 'playing') break;
          const host = room.peers.get(room.hostId);
          if (!host || host.id === sender.id) break;
          sendTo(host.ws, {
            type: 'remote_bot_hit',
            attackerId: sender.id,
            attackerName: sender.name,
            botId: sanitizeStr(msg.botId, 40, ''),
            damage: Math.round(clampNum(msg.damage, 1, 400, 20)),
            headshot: Boolean(msg.headshot),
            weaponName: sanitizeStr(msg.weaponName, 32, 'Rifle'),
            weaponId: sanitizeStr(msg.weaponId, 32, sender.weapon),
          });
          break;
        }
        default:
          break;
      }
    });

    ws.on('close', () => {
      currentRoomCode = leaveCurrentRoom(peerId, currentRoomCode);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`STRIKELINE full-stack server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start STRIKELINE server:', err);
  process.exit(1);
});
