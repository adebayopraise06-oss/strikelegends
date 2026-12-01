import { soundEngine } from './audio';
import { BOT_ROSTER, BotConfig } from './bots';
import { resolveOperatorName } from './challenges';
import {
  BotDifficulty,
  LobbySlot,
  LobbyState,
  MAP_ORDER,
  MapId,
  MapVoteOption,
  MatchMode,
  MatchSettings,
  PublicRoomSummary,
  RemotePeerLaunchInfo,
  WeaponId,
} from './types';

export type LobbyJoinMode = 'quickplay' | 'create' | 'join';

export interface MultiplayerMatchSession {
  localPeerId: string;
  roomCode: string;
  hostId: string;
  isHost: boolean;
  peers: RemotePeerLaunchInfo[];
  send: (payload: Record<string, unknown>) => void;
  setHandlers: (handlers: MultiplayerMatchHandlers) => void;
  close: () => void;
}

export interface MultiplayerMatchHandlers {
  onRemoteState?: (msg: Record<string, unknown>) => void;
  onRemoteFire?: (msg: Record<string, unknown>) => void;
  onIncomingDamage?: (msg: Record<string, unknown>) => void;
  onHitConfirmed?: (msg: Record<string, unknown>) => void;
  onRemoteKill?: (msg: Record<string, unknown>) => void;
  onRemoteBotsState?: (msg: Record<string, unknown>) => void;
  onRemoteBotHit?: (msg: Record<string, unknown>) => void;
  onPeerLeft?: (peerId: string, newHostId: string) => void;
  onPeerJoined?: (peer: RemotePeerLaunchInfo) => void;
}

interface ServerLobbyPeer {
  id: string;
  name: string;
  weapon: WeaponId;
  characterSkin: string;
  color: string;
  ready: boolean;
  votedMap: MapId | null;
  isHost: boolean;
  slotIndex: number;
}

export async function fetchPublicRooms(): Promise<PublicRoomSummary[]> {
  try {
    const res = await fetch('/api/rooms', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = (await res.json()) as { rooms?: PublicRoomSummary[] };
    return Array.isArray(data.rooms) ? data.rooms : [];
  } catch {
    return [];
  }
}

export class MatchOrchestrator {
  private settings: MatchSettings;
  private onStateChange: (state: LobbyState) => void;
  private onMatchLaunch: (
    botConfigs: BotConfig[],
    winningMap: MapId,
    session: MultiplayerMatchSession | null,
    overrideMode?: MatchMode,
    overrideDuration?: number,
    overrideTotalSlots?: number,
    overrideDifficulty?: BotDifficulty
  ) => void;

  private ws: WebSocket | null = null;
  private matchHandlers: MultiplayerMatchHandlers = {};
  private handoffToMatch = false;
  private stopped = false;

  private localPeerId = `p_${Math.random().toString(36).slice(2, 8)}`;
  private lobbyCode = '';
  private hostId = '';
  private waitRemaining = 14;
  private totalWait = 14;
  private phase: LobbyState['phase'] = 'waiting';
  private onlineConnected = false;
  private roomError: string | null = null;
  private roomDifficulty: BotDifficulty | undefined = undefined;

  private serverPeers: ServerLobbyPeer[] = [];
  private candidateMaps: MapId[] = [];
  private playerVotedMap: MapId | null = null;

  // Offline / fallback timer if WS unavailable
  private fallbackTimerId: number | null = null;
  private botVotes = new Map<string, MapId>();
  private scheduledBotIds: string[] = [];

  constructor(
    settings: MatchSettings,
    onStateChange: (state: LobbyState) => void,
    onMatchLaunch: (
      botConfigs: BotConfig[],
      winningMap: MapId,
      session: MultiplayerMatchSession | null,
      overrideMode?: MatchMode,
      overrideDuration?: number,
      overrideTotalSlots?: number,
      overrideDifficulty?: BotDifficulty
    ) => void
  ) {
    this.settings = { ...settings };
    this.onStateChange = onStateChange;
    this.onMatchLaunch = onMatchLaunch;
  }

  public start(joinMode: LobbyJoinMode = 'quickplay', roomCode?: string) {
    this.stop();
    this.stopped = false;
    this.handoffToMatch = false;
    this.roomError = null;
    this.phase = 'waiting';
    this.waitRemaining = 14;
    this.totalWait = 14;
    this.playerVotedMap = null;
    this.serverPeers = [];
    this.rollLocalCandidates(true);
    this.initBotPool();

    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${wsProtocol}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      const connectTimeout = window.setTimeout(() => {
        if (!this.onlineConnected && !this.stopped && this.ws === ws) {
          this.startLocalFallback();
        }
      }, 2500);

      ws.onopen = () => {
        window.clearTimeout(connectTimeout);
        if (this.stopped) {
          ws.close();
          return;
        }
        this.onlineConnected = true;
        this.sendWs({
          type:
            joinMode === 'join'
              ? 'join_room'
              : joinMode === 'create'
                ? 'create_room'
                : 'quickplay',
          roomCode: roomCode?.trim().toUpperCase(),
          name: resolveOperatorName(this.settings.username),
          weapon: this.settings.primaryWeapon,
          characterSkin: this.settings.characterSkin,
          mode: this.settings.mode,
          difficulty: this.settings.difficulty,
          mapId: this.settings.mapId,
          durationSeconds: this.settings.durationSeconds,
          totalSlots: this.settings.totalSlots,
        });
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        const type = typeof msg.type === 'string' ? msg.type : '';

        if (type === 'welcome' && typeof msg.peerId === 'string') {
          this.localPeerId = msg.peerId;
          return;
        }

        if (type === 'room_error') {
          this.roomError =
            typeof msg.message === 'string' ? msg.message : 'Unable to join room.';
          this.emit();
          return;
        }

        if (type === 'lobby_state') {
          this.handleServerLobbyState(msg);
          return;
        }

        if (type === 'match_start') {
          this.handleServerMatchStart(msg);
          return;
        }

        // In-match relayed events
        if (type === 'remote_player_state') {
          this.matchHandlers.onRemoteState?.(msg);
        } else if (type === 'remote_player_fire') {
          this.matchHandlers.onRemoteFire?.(msg);
        } else if (type === 'incoming_damage') {
          this.matchHandlers.onIncomingDamage?.(msg);
        } else if (type === 'hit_confirmed') {
          this.matchHandlers.onHitConfirmed?.(msg);
        } else if (type === 'remote_kill_event') {
          this.matchHandlers.onRemoteKill?.(msg);
        } else if (type === 'remote_bots_state') {
          this.matchHandlers.onRemoteBotsState?.(msg);
        } else if (type === 'remote_bot_hit') {
          this.matchHandlers.onRemoteBotHit?.(msg);
        } else if (type === 'peer_left' && typeof msg.peerId === 'string') {
          if (typeof msg.hostId === 'string') this.hostId = msg.hostId;
          this.matchHandlers.onPeerLeft?.(msg.peerId, this.hostId);
        } else if (type === 'peer_joined_match' && msg.peer && typeof msg.peer === 'object') {
          this.matchHandlers.onPeerJoined?.(msg.peer as RemotePeerLaunchInfo);
        }
      };

      ws.onerror = () => {
        window.clearTimeout(connectTimeout);
        if (!this.onlineConnected && !this.stopped) {
          this.startLocalFallback();
        }
      };

      ws.onclose = () => {
        window.clearTimeout(connectTimeout);
        this.onlineConnected = false;
      };
    } catch {
      this.startLocalFallback();
    }

    this.emit();
  }

  private sendWs(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private handleServerLobbyState(msg: Record<string, unknown>) {
    const prevCount = this.serverPeers.length;
    this.lobbyCode = typeof msg.roomCode === 'string' ? msg.roomCode : this.lobbyCode;
    this.hostId = typeof msg.hostId === 'string' ? msg.hostId : this.hostId;
    this.waitRemaining =
      typeof msg.waitRemaining === 'number' ? msg.waitRemaining : this.waitRemaining;
    if (Array.isArray(msg.candidateMaps)) {
      this.candidateMaps = msg.candidateMaps.filter(
        (m): m is MapId => typeof m === 'string' && MAP_ORDER.includes(m as MapId)
      );
    }
    if (Array.isArray(msg.peers)) {
      this.serverPeers = msg.peers as ServerLobbyPeer[];
    }
    const me = this.serverPeers.find((p) => p.id === this.localPeerId);
    this.playerVotedMap = me?.votedMap ?? null;

    if (typeof msg.totalSlots === 'number' && msg.totalSlots !== this.settings.totalSlots) {
      this.settings.totalSlots = msg.totalSlots;
    }
    if (msg.difficulty === 'easy' || msg.difficulty === 'normal' || msg.difficulty === 'hard') {
      this.roomDifficulty = msg.difficulty;
    }

    this.initBotPool();
    if (this.serverPeers.length > prevCount && prevCount > 0) {
      soundEngine.playLobbyCue(true);
    } else if (this.waitRemaining > 0 && this.waitRemaining < this.totalWait) {
      soundEngine.playLobbyCue(false);
    }
    this.emit();
  }

  private handleServerMatchStart(msg: Record<string, unknown>) {
    if (this.handoffToMatch) return;
    this.handoffToMatch = true;
    this.phase = 'ready';

    const roomCode = typeof msg.roomCode === 'string' ? msg.roomCode : this.lobbyCode;
    const hostId = typeof msg.hostId === 'string' ? msg.hostId : this.hostId;
    const winningMap =
      typeof msg.winningMap === 'string' && MAP_ORDER.includes(msg.winningMap as MapId)
        ? (msg.winningMap as MapId)
        : this.settings.mapId;
    const mode =
      msg.mode === 'zone_control' || msg.mode === 'arena_brawl'
        ? (msg.mode as MatchMode)
        : this.settings.mode;
    const difficulty: BotDifficulty =
      msg.difficulty === 'easy' || msg.difficulty === 'normal' || msg.difficulty === 'hard'
        ? (msg.difficulty as BotDifficulty)
        : (this.roomDifficulty ?? this.settings.difficulty);
    const duration =
      typeof msg.durationSeconds === 'number' ? msg.durationSeconds : this.settings.durationSeconds;
    const totalSlots =
      typeof msg.totalSlots === 'number' ? msg.totalSlots : this.settings.totalSlots;
    const peers = Array.isArray(msg.peers) ? (msg.peers as RemotePeerLaunchInfo[]) : [];

    const botCount = Math.max(0, totalSlots - peers.length);
    const botConfigs: BotConfig[] = [];
    for (let i = 0; i < botCount; i++) {
      botConfigs.push(BOT_ROSTER[i % BOT_ROSTER.length]);
    }

    const wsRef = this.ws;
    const session: MultiplayerMatchSession = {
      localPeerId: this.localPeerId,
      roomCode,
      hostId,
      isHost: hostId === this.localPeerId,
      peers,
      send: (payload) => {
        if (wsRef && wsRef.readyState === WebSocket.OPEN) {
          wsRef.send(JSON.stringify(payload));
        }
      },
      setHandlers: (handlers) => {
        this.matchHandlers = handlers;
      },
      close: () => {
        if (wsRef && wsRef.readyState === WebSocket.OPEN) {
          wsRef.send(JSON.stringify({ type: 'leave_room' }));
          wsRef.close();
        }
        if (this.ws === wsRef) this.ws = null;
      },
    };

    soundEngine.playLobbyCue(true);
    this.emit();
    this.onMatchLaunch(botConfigs, winningMap, session, mode, duration, totalSlots, difficulty);
  }

  private rollLocalCandidates(includePreferred: boolean) {
    const others = MAP_ORDER.filter((m) => !includePreferred || m !== this.settings.mapId);
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }
    this.candidateMaps = includePreferred
      ? [this.settings.mapId, others[0], others[1]]
      : [others[0], others[1], others[2]];
    this.playerVotedMap = null;
    this.botVotes.clear();
  }

  private initBotPool() {
    const humanCount = Math.max(1, this.serverPeers.length);
    const botCount = Math.max(0, this.settings.totalSlots - humanCount);
    this.scheduledBotIds = [];
    for (let i = 0; i < botCount; i++) {
      const cfg = BOT_ROSTER[i % BOT_ROSTER.length];
      this.scheduledBotIds.push(`${cfg.name} (AI)`);
    }
  }

  private startLocalFallback() {
    if (this.fallbackTimerId !== null) return;
    this.lobbyCode = `SL-${Math.floor(1000 + Math.random() * 9000)}`;
    this.hostId = this.localPeerId;
    this.onlineConnected = false;
    this.emit();

    this.fallbackTimerId = window.setInterval(() => {
      if (this.phase !== 'waiting') return;
      this.waitRemaining -= 1;
      if (this.waitRemaining > 0) {
        soundEngine.playLobbyCue(false);
        this.emit();
      } else {
        this.fillAndLaunch();
      }
    }, 1000);
  }

  public castPlayerMapVote(mapId: MapId) {
    if (!this.candidateMaps.includes(mapId)) return;
    this.playerVotedMap = mapId;
    soundEngine.playLobbyCue(true);
    if (this.onlineConnected) {
      this.sendWs({ type: 'vote_map', mapId });
    }
    this.emit();
  }

  public rerollMapVotes() {
    if (this.phase !== 'waiting') return;
    if (this.onlineConnected) {
      this.sendWs({ type: 'reroll_maps' });
    } else {
      this.rollLocalCandidates(false);
      soundEngine.playLobbyCue(false);
      this.emit();
    }
  }

  public updateSettings(next: MatchSettings) {
    this.settings = { ...next };
    this.initBotPool();
    if (this.onlineConnected) {
      this.sendWs({
        type: 'update_meta',
        name: resolveOperatorName(next.username),
        weapon: next.primaryWeapon,
        characterSkin: next.characterSkin,
        mode: next.mode,
        difficulty: next.difficulty,
        totalSlots: next.totalSlots,
        durationSeconds: next.durationSeconds,
      });
    }
    this.emit();
  }

  public fillAndLaunch() {
    if (this.phase === 'ready') return;
    if (this.onlineConnected) {
      this.sendWs({ type: 'launch_match' });
      return;
    }

    if (this.fallbackTimerId !== null) {
      clearInterval(this.fallbackTimerId);
      this.fallbackTimerId = null;
    }

    this.phase = 'filling';
    this.waitRemaining = 0;
    soundEngine.playLobbyCue(true);
    this.emit();

    const { winningMap } = this.computeVotes();
    const botCount = Math.max(0, this.settings.totalSlots - 1);
    const botConfigs: BotConfig[] = [];
    for (let i = 0; i < botCount; i++) {
      botConfigs.push(BOT_ROSTER[i % BOT_ROSTER.length]);
    }

    window.setTimeout(() => {
      if (this.phase !== 'filling') return;
      this.phase = 'ready';
      this.emit();
      this.onMatchLaunch(botConfigs, winningMap, null);
    }, 450);
  }

  private computeVotes(): { mapVotes: MapVoteOption[]; winningMap: MapId } {
    const mapVotes: MapVoteOption[] = this.candidateMaps.map((mapId) => ({
      mapId,
      votes: 0,
      voterNames: [],
    }));

    const addVote = (mapId: MapId | null | undefined, voter: string) => {
      if (!mapId) return;
      const opt = mapVotes.find((v) => v.mapId === mapId);
      if (opt) {
        opt.votes += 1;
        opt.voterNames.push(voter);
      }
    };

    if (this.serverPeers.length > 0) {
      for (const peer of this.serverPeers) {
        addVote(peer.votedMap, peer.name);
      }
    } else if (this.playerVotedMap) {
      addVote(this.playerVotedMap, resolveOperatorName(this.settings.username));
    }

    for (const [botName, mapId] of this.botVotes.entries()) {
      addVote(mapId, botName.replace(' (AI)', ''));
    }

    let winningMap = this.candidateMaps[0] ?? this.settings.mapId;
    let maxVotes = -1;
    for (const opt of mapVotes) {
      if (
        opt.votes > maxVotes ||
        (opt.votes === maxVotes && opt.mapId === this.playerVotedMap)
      ) {
        maxVotes = opt.votes;
        winningMap = opt.mapId;
      }
    }
    if (maxVotes === 0 && this.playerVotedMap) {
      winningMap = this.playerVotedMap;
    }

    return { mapVotes, winningMap };
  }

  private buildSlots(fillBots: boolean): LobbySlot[] {
    const slots: LobbySlot[] = [];
    const total = this.settings.totalSlots;

    if (this.serverPeers.length > 0) {
      for (let i = 0; i < this.serverPeers.length && slots.length < total; i++) {
        const p = this.serverPeers[i];
        slots.push({
          slotIndex: slots.length,
          status: 'human',
          id: p.id,
          name: p.isHost ? `${p.name} (HOST)` : p.id === this.localPeerId ? `${p.name} (YOU)` : p.name,
          color: p.color,
          weapon: p.weapon,
          ready: p.ready,
        });
      }
    } else {
      slots.push({
        slotIndex: 0,
        status: 'human',
        id: this.localPeerId,
        name: `${resolveOperatorName(this.settings.username)} (HOST)`,
        color: '#06b6d4',
        weapon: this.settings.primaryWeapon,
        ready: true,
      });
    }

    let botIdx = 0;
    while (slots.length < total) {
      if (fillBots) {
        const bot = BOT_ROSTER[botIdx % BOT_ROSTER.length];
        slots.push({
          slotIndex: slots.length,
          status: 'bot',
          id: bot.id,
          name: `${bot.name} (AI)`,
          color: bot.colorHex,
          weapon: bot.weapon,
          ready: true,
        });
        botIdx++;
      } else {
        slots.push({
          slotIndex: slots.length,
          status: 'waiting',
          id: `open_${slots.length}`,
          name: 'Open Slot · Joinable via Code',
          color: '#475569',
          weapon: 'pulse_smg',
          ready: false,
        });
      }
    }

    return slots;
  }

  private emit() {
    const fillBots = this.phase === 'filling' || this.phase === 'ready';
    const slots = this.buildSlots(fillBots);
    const humanCount = slots.filter((s) => s.status === 'human').length;
    const botCount = slots.filter((s) => s.status === 'bot').length;
    const { mapVotes, winningMap } = this.computeVotes();

    this.onStateChange({
      lobbyCode: this.lobbyCode || 'CONNECTING...',
      phase: this.phase,
      waitSecondsRemaining: Math.max(0, this.waitRemaining),
      totalWaitSeconds: this.totalWait,
      slots,
      humanCount,
      botCount,
      mapVotes,
      playerVotedMap: this.playerVotedMap,
      winningMap,
      difficulty: this.roomDifficulty ?? this.settings.difficulty,
      isHost: !this.hostId || this.hostId === this.localPeerId,
      onlineConnected: this.onlineConnected,
      roomError: this.roomError,
    });
  }

  public stop() {
    this.stopped = true;
    if (this.fallbackTimerId !== null) {
      clearInterval(this.fallbackTimerId);
      this.fallbackTimerId = null;
    }
    if (this.ws && !this.handoffToMatch) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: 'leave_room' }));
        }
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}
