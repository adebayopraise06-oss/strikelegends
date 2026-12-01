import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArenaData, buildArena, resolveEntityPhysics, WallRunSurface } from './arena';
import { soundEngine } from './audio';
import { BOT_ROSTER, BotConfig, BotEntity, createBotEntity, hasLineOfSight, TargetCandidate, updateBotAI } from './bots';
import { CharacterRig, createCharacterRig } from './character';
import { resolveOperatorName } from './challenges';
import {
  ALL_WEAPONS_ORDER,
  CHARACTER_SKINS,
  ChallengeMetric,
  CharacterSkinId,
  CombatantStats,
  DamageMarker,
  DIFFICULTY_PROFILES,
  EnemyIndicator,
  GamePhase,
  HudSnapshot,
  KillFeedItem,
  MAPS,
  MapId,
  MatchSettings,
  POWERUPS,
  POWERUP_ORDER,
  PowerUpType,
  RemotePeerLaunchInfo,
  SkinId,
  WEAPON_ORDER,
  WEAPONS,
  WeaponId,
} from './types';
import { MultiplayerMatchSession } from './orchestrator';
import { createWeaponRig, WeaponRig } from './weapons';

interface TracerEffect {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
}

interface ExplosionRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface ShockRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  startScale: number;
  maxScale: number;
}

interface Projectile {
  ownerId: string;
  ownerName: string;
  ownerIsPlayer: boolean;
  weapon: WeaponId;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  splashRadius: number;
  age: number;
  mesh: THREE.Mesh;
}

interface WorldDamageNumber {
  id: number;
  worldPos: THREE.Vector3;
  amount: number;
  headshot: boolean;
  shielded: boolean;
  age: number;
}

interface RemotePlayerState {
  id: string;
  name: string;
  color: string;
  characterSkin: CharacterSkinId;
  entity: BotEntity;
  targetPos: THREE.Vector3;
  targetYaw: number;
  sliding: boolean;
  reloading: boolean;
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _up = new THREE.Vector3(0, 1, 0);
const _raycaster = new THREE.Raycaster();

export class FpsGameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onPhaseChange: (phase: GamePhase) => void;
  private onChallengeEvent?: (
    deltas: Partial<Record<ChallengeMetric, number>>,
    maxValues?: Partial<Record<ChallengeMetric, number>>
  ) => void;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private arena: ArenaData;
  private weaponRig: WeaponRig;
  private characterRig: CharacterRig;
  private pmremEnv: THREE.Texture;
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  private frameId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private disposed = false;
  private hudEmitAccum = 0;

  // Match state
  private phase: GamePhase = 'menu';
  private settings: MatchSettings;
  private timeRemaining = 150;
  private nextId = 1;

  // Player state
  private playerPos = new THREE.Vector3(0, 0.1, 18);
  private playerVel = new THREE.Vector3();
  private playerYaw = 0;
  private playerPitch = 0;
  private playerHealth = 100;
  private playerMaxHealth = 100;
  private playerShield = 0;
  private playerMaxShield = 75;
  private playerAlive = true;
  private playerRespawnTimer = 0;
  private playerGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private airJumpsLeft = 1;
  private maxAirJumps = 1;
  private isWallRunning = false;
  private wallRunSide: 'left' | 'right' | null = null;
  private wallRunSurface: WallRunSurface | null = null;
  private wallRunCooldowns = new Map<string, number>();
  private wallStepAccum = 0;
  private slideTimer = 0;
  private slideCooldown = 0;
  private slideDir = new THREE.Vector3();
  private eyeHeight = 1.72;
  private cameraRoll = 0;
  private currentFov = 78;
  private footstepAccum = 0;

  // Player stats & weapons
  private playerKills = 0;
  private playerDeaths = 0;
  private playerScore = 0;
  private playerDamageDealt = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private streakCount = 0;
  private bestStreak = 0;
  private streakBanner: string | null = null;
  private streakBannerTimer = 0;
  private elimBanner: { victim: string; points: number; headshot: boolean } | null = null;
  private elimBannerTimer = 0;
  private objectiveBanner: string | null = null;
  private objectiveBannerTimer = 0;
  private challengeBanner: string | null = null;
  private challengeBannerTimer = 0;
  private killerName: string | null = null;
  private killerWeapon: string | null = null;

  private availableWeapons: WeaponId[] = ['pulse_smg', 'rail_carbine'];
  private currentWeapon: WeaponId = 'pulse_smg';
  private prevWeapon: WeaponId = 'rail_carbine';
  private ammo: Record<WeaponId, number> = FpsGameEngine.buildFullAmmoMap();
  private fireCooldown = 0;
  private reloading = false;
  private reloadTimer = 0;
  private swapTimer = 0;
  private swapDuration = 0.16;
  private activePowerUps: Partial<Record<PowerUpType, number>> = {};
  private powerUpCooldown = 0;
  private readonly powerUpCooldownDuration = 14;

  // Input state
  private keys: Record<string, boolean> = {};
  private mouseDownLeft = false;
  private mouseDownRight = false;
  private pointerLocked = false;
  private dragAimActive = false;
  private loadoutDragActive = false;
  private semiFireLock = false;
  private aimAssistFriction = 1.0;
  private mouseAimActiveTimer = 0;
  private aimbotLockedName: string | null = null;

  private static buildFullAmmoMap(): Record<WeaponId, number> {
    const map = {} as Record<WeaponId, number>;
    for (const id of ALL_WEAPONS_ORDER) {
      map[id] = WEAPONS[id].magSize;
    }
    return map;
  }

  // Visual feedback state
  private hitmarkerType: 'none' | 'body' | 'shield' | 'head' | 'kill' = 'none';
  private hitmarkerAge = 1;
  private hitmarkerSeq = 0;
  private damageFlash = 0;
  private damageAngle: number | null = null;
  private recoilOffsetPitch = 0;
  private recoilOffsetYaw = 0;
  private recoilVelPitch = 0;
  private recoilVelYaw = 0;
  private screenShakeTrauma = 0;
  private shakePhase = 0;
  private shakeRollPunch = 0;
  private fireFovPunch = 0;
  private recoilDirSign = 1;
  private crosshairRecoilSpread = 0;

  // Entities & Effects
  private bots: BotEntity[] = [];
  private remotePlayers = new Map<string, RemotePlayerState>();
  private mpSession: MultiplayerMatchSession | null = null;
  private mpSyncAccum = 0;
  private mpBotSyncAccum = 0;
  private healBroadcastPending = false;
  private tracers: TracerEffect[] = [];
  private sparks: SparkParticle[] = [];
  private explosions: ExplosionRing[] = [];
  private shockRings: ShockRing[] = [];
  private projectiles: Projectile[] = [];
  private worldDamageNumbers: WorldDamageNumber[] = [];
  private killFeed: KillFeedItem[] = [];

  // Control Zone state
  private zoneIndex = 0;
  private zoneRotateTimer = 40;
  private zoneTickAccum = 0;
  private zoneHolderId: string | null = null;
  private zoneHolderName: string | null = null;
  private zoneContested = false;
  private playerInsideZone = false;

  // Shared geometries/materials for dynamic effects
  private sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
  private projGeo = new THREE.SphereGeometry(0.24, 12, 10);
  private expGeo = new THREE.SphereGeometry(1, 20, 14);
  private tracerGeo = new THREE.CylinderGeometry(0.025, 0.025, 1, 6);
  private shockRingGeo = new THREE.TorusGeometry(0.9, 0.075, 8, 28);

  constructor(
    container: HTMLElement,
    initialSettings: MatchSettings,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onPhaseChange: (phase: GamePhase) => void,
    onChallengeEvent?: (
      deltas: Partial<Record<ChallengeMetric, number>>,
      maxValues?: Partial<Record<ChallengeMetric, number>>
    ) => void
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.onHudUpdate = onHudUpdate;
    this.onPhaseChange = onPhaseChange;
    this.onChallengeEvent = onChallengeEvent;
    this.currentFov = initialSettings.fov;

    // Probe software WebGL once
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1220);
    this.scene.fog = new THREE.FogExp2(0x0b1220, 0.0085);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremEnv;
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(this.currentFov, w / h, 0.08, 280);
    this.scene.add(this.camera);

    // 3-Point Warm/Cool Lighting Rig (dynamically updated per map theme)
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.75);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1e0, 1.85);
    this.sunLight.position.set(28, 46, 22);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 115;
    this.sunLight.shadow.camera.left = -40;
    this.sunLight.shadow.camera.right = 40;
    this.sunLight.shadow.camera.top = 40;
    this.sunLight.shadow.camera.bottom = -40;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    this.rimLight.position.set(-30, 18, -28);
    this.scene.add(this.rimLight);

    // Build Arena & Weapon Rig
    this.arena = buildArena(this.renderer, this.settings.mapId);
    this.scene.add(this.arena.group);
    this.applyArenaAtmosphere();

    this.weaponRig = createWeaponRig();
    this.camera.add(this.weaponRig.root);
    this.weaponRig.root.visible = false; // Hidden in menu/loadout

    this.characterRig = createCharacterRig();
    this.characterRig.setCharacterSkin(this.settings.characterSkin);
    this.characterRig.root.position.copy(this.arena.loadoutSpot);
    this.characterRig.root.visible = false;
    this.scene.add(this.characterRig.root);

    this.tracerGeo.rotateX(Math.PI / 2);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.spawnBots(this.getDefaultBotConfigs(Math.max(1, this.settings.totalSlots - 1)));
    this.emitHudSnapshot();
    this.startLoop();
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('wheel', this.handleWheel, { passive: true });
    window.addEventListener('contextmenu', this.handleContextMenu);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleContextMenu = (e: MouseEvent) => {
    if (this.phase === 'playing') {
      e.preventDefault();
    }
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handlePointerLockChange = () => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    this.pointerLocked = locked;
    if (!locked && this.phase === 'playing') {
      // Clear held inputs on unlock so player never drifts
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this.keys = {};
    }
    this.emitHudSnapshot();
  };

  public requestLock() {
    soundEngine.unlock();
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Fallback drag-aim still works if sandbox blocks pointer lock
    }
  }

  private isAdminWeapon(id: WeaponId = this.currentWeapon): boolean {
    return id === 'prism_sniper' || id === 'hellfire_shotgun' || id === 'abyssal_rifle';
  }

  private getWeaponSkin(id: WeaponId): SkinId {
    if (this.settings.weaponSkins[id]) return this.settings.weaponSkins[id]!;
    if (id === 'hellfire_shotgun') return 'infernal_devil';
    if (id === 'abyssal_rifle') return 'abyssal_tide';
    return id === 'prism_sniper' ? 'singularity_prism' : 'signature';
  }

  public setLoadoutPreview(weaponId: WeaponId, skinId?: SkinId) {
    const resolvedSkin = skinId ?? this.getWeaponSkin(weaponId);
    this.characterRig.setWeapon(weaponId, resolvedSkin);
  }

  public triggerLoadoutInspect() {
    this.characterRig.triggerInspect();
  }

  private applyArenaAtmosphere() {
    const t = this.arena.theme;
    this.scene.background = new THREE.Color(t.skyColor);
    this.scene.fog = new THREE.FogExp2(t.fogColor, t.fogDensity);
    this.hemiLight.color.setHex(t.hemiSky);
    this.hemiLight.groundColor.setHex(t.hemiGround);
    this.hemiLight.intensity = t.hemiIntensity;
    this.sunLight.color.setHex(t.sunColor);
    this.sunLight.intensity = t.sunIntensity;
    this.sunLight.position.set(t.sunPos[0], t.sunPos[1], t.sunPos[2]);
    this.rimLight.color.setHex(t.rimColor);
    this.rimLight.intensity = t.rimIntensity;
  }

  public loadMap(mapId: MapId) {
    if (this.arena && this.arena.mapId === mapId) return;
    if (this.arena) {
      this.scene.remove(this.arena.group);
      this.arena.dispose();
    }
    this.arena = buildArena(this.renderer, mapId);
    this.scene.add(this.arena.group);
    this.applyArenaAtmosphere();
    this.characterRig.root.position.copy(this.arena.loadoutSpot);
    if (this.phase === 'menu' || this.phase === 'lobby') {
      this.spawnBots(this.getDefaultBotConfigs(Math.max(1, this.settings.totalSlots - 1)));
    }
    this.emitHudSnapshot();
  }

  public updateSettings(next: Partial<MatchSettings>) {
    const wasAdmin = this.settings.adminUnlocked;
    this.settings = { ...this.settings, ...next };
    soundEngine.setMuted(this.settings.muted);
    if (next.fov !== undefined) {
      this.currentFov = next.fov;
    }
    if (next.difficulty !== undefined) {
      const diffProf = DIFFICULTY_PROFILES[this.settings.difficulty];
      for (const b of this.bots) {
        b.difficulty = this.settings.difficulty;
        b.maxHealth = diffProf.maxHealth;
        b.health = Math.min(b.health, diffProf.maxHealth);
      }
    }
    if (next.mapId && next.mapId !== this.arena.mapId && this.phase !== 'playing' && this.phase !== 'paused') {
      this.loadMap(next.mapId);
    }
    if (next.characterSkin !== undefined) {
      this.characterRig.setCharacterSkin(this.settings.characterSkin);
    }
    if (this.phase === 'loadout') {
      this.characterRig.setCharacterSkin(this.settings.characterSkin);
      this.characterRig.setWeapon(
        this.settings.primaryWeapon,
        this.getWeaponSkin(this.settings.primaryWeapon)
      );
    }
    if (!wasAdmin && this.settings.adminUnlocked) {
      soundEngine.unlock();
      soundEngine.playAdminUnlock();
      if (this.phase === 'playing' || this.phase === 'paused') {
        const primary = next.primaryWeapon ?? 'hellfire_shotgun';
        const secondary =
          next.secondaryWeapon && next.secondaryWeapon !== primary
            ? next.secondaryWeapon
            : primary === 'abyssal_rifle'
              ? 'prism_sniper'
              : 'abyssal_rifle';
        this.settings.primaryWeapon = primary;
        this.settings.secondaryWeapon = secondary;
        this.availableWeapons = [primary, secondary];
        this.ammo.prism_sniper = WEAPONS.prism_sniper.magSize;
        this.ammo.hellfire_shotgun = WEAPONS.hellfire_shotgun.magSize;
        this.ammo.abyssal_rifle = WEAPONS.abyssal_rifle.magSize;
        this.prevWeapon = secondary;
        this.currentWeapon = primary;
        this.reloading = false;
        this.reloadTimer = 0;
        this.weaponRig.setActiveWeapon(primary, this.getWeaponSkin(primary));
        this.objectiveBanner =
          'ADMIN OVERRIDE: HELLFIRE REAPER X · HYPERPRISM X1 · LEVIATHAN ABYSS X UNLOCKED';
        this.objectiveBannerTimer = 3.8;
        this.emitHudSnapshot();
      }
    } else if (
      next.weaponSkins !== undefined &&
      (this.phase === 'playing' || this.phase === 'paused')
    ) {
      this.weaponRig.setActiveWeapon(this.currentWeapon, this.getWeaponSkin(this.currentWeapon));
    }
  }

  public setUiPhase(phase: 'menu' | 'loadout' | 'lobby') {
    this.phase = phase;
    this.onPhaseChange(phase);
    this.weaponRig.root.visible = false;
    this.characterRig.root.visible = phase === 'loadout';
    if (phase === 'loadout') {
      this.bots.forEach((b) => {
        b.group.visible = false;
      });
      this.characterRig.setCharacterSkin(this.settings.characterSkin);
      this.characterRig.setWeapon(
        this.settings.primaryWeapon,
        this.getWeaponSkin(this.settings.primaryWeapon)
      );
      this.camera.fov = 48;
      this.camera.updateProjectionMatrix();
    } else {
      this.bots.forEach((b) => {
        b.group.visible = b.alive;
      });
      this.camera.fov = this.settings.fov;
      this.camera.updateProjectionMatrix();
    }
    this.emitHudSnapshot();
  }

  private getDefaultBotConfigs(count: number): BotConfig[] {
    const res: BotConfig[] = [];
    for (let i = 0; i < count; i++) {
      res.push(BOT_ROSTER[i % BOT_ROSTER.length]);
    }
    return res;
  }

  private computeAvailableWeapons(settings: MatchSettings): WeaponId[] {
    const primary = settings.primaryWeapon;
    const secondary =
      settings.secondaryWeapon && settings.secondaryWeapon !== primary
        ? settings.secondaryWeapon
        : WEAPON_ORDER.find((w) => w !== primary)!;
    return [primary, secondary];
  }

  public startMatch(
    settings: MatchSettings,
    orchestratedBots?: BotConfig[],
    overrideMapId?: MapId,
    mpSession?: MultiplayerMatchSession | null
  ) {
    soundEngine.unlock();
    const targetMap = overrideMapId ?? settings.mapId;
    this.settings = { ...settings, mapId: targetMap };
    soundEngine.setMuted(settings.muted);
    this.loadMap(targetMap);

    this.timeRemaining = settings.durationSeconds;
    this.phase = 'playing';
    this.onPhaseChange('playing');
    this.characterRig.root.visible = false;

    this.availableWeapons = this.computeAvailableWeapons(settings);
    this.currentWeapon = this.availableWeapons[0];
    this.prevWeapon = this.availableWeapons[1] ?? this.availableWeapons[0];
    this.weaponRig.setActiveWeapon(this.currentWeapon, this.getWeaponSkin(this.currentWeapon));

    // Reset player stats & loadouts
    this.playerKills = 0;
    this.playerDeaths = 0;
    this.playerScore = 0;
    this.playerDamageDealt = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.streakCount = 0;
    this.bestStreak = 0;
    this.streakBanner = null;
    this.elimBanner = null;
    this.objectiveBanner = null;
    this.killFeed = [];
    this.worldDamageNumbers = [];
    this.activePowerUps = {};
    this.powerUpCooldown = 0;
    this.clearDynamicEntities();
    this.clearRemotePlayers();

    if (this.mpSession && this.mpSession !== mpSession) {
      this.mpSession.close();
    }
    this.mpSession = mpSession ?? null;
    this.mpSyncAccum = 0;
    this.mpBotSyncAccum = 0;

    // Reset zone
    this.zoneIndex = 0;
    this.zoneRotateTimer = 40;
    this.zoneHolderId = null;
    this.zoneHolderName = null;
    this.zoneContested = false;

    this.respawnPlayer();
    const botList =
      orchestratedBots !== undefined
        ? orchestratedBots
        : this.getDefaultBotConfigs(Math.max(1, settings.totalSlots - 1));
    this.spawnBots(botList);

    if (this.mpSession) {
      this.registerMultiplayerSession(this.mpSession);
    }

    this.weaponRig.root.visible = true;
    this.requestLock();
    this.emitHudSnapshot();
  }

  public resumeMatch() {
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.onPhaseChange('playing');
      this.requestLock();
      this.emitHudSnapshot();
    }
  }

  public pauseMatch() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.onPhaseChange('paused');
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      this.keys = {};
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this.emitHudSnapshot();
    }
  }

  public returnToMenu() {
    this.phase = 'menu';
    this.onPhaseChange('menu');
    this.weaponRig.root.visible = false;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.keys = {};
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.clearRemotePlayers();
    if (this.mpSession) {
      this.mpSession.close();
      this.mpSession = null;
    }
    this.emitHudSnapshot();
  }

  private clearDynamicEntities() {
    this.tracers.forEach((t) => {
      this.scene.remove(t.mesh);
      t.mat.dispose();
    });
    this.tracers = [];
    this.sparks.forEach((s) => {
      this.scene.remove(s.mesh);
      (s.mesh.material as THREE.Material).dispose();
    });
    this.sparks = [];
    this.explosions.forEach((ex) => {
      this.scene.remove(ex.mesh);
      ex.mat.dispose();
    });
    this.explosions = [];
    this.shockRings.forEach((sr) => {
      this.scene.remove(sr.mesh);
      sr.mat.dispose();
    });
    this.shockRings = [];
    this.projectiles.forEach((p) => {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    });
    this.projectiles = [];
  }

  private clearRemotePlayers() {
    for (const rp of this.remotePlayers.values()) {
      this.scene.remove(rp.entity.group);
    }
    this.remotePlayers.clear();
  }

  private spawnRemotePlayer(peer: RemotePeerLaunchInfo) {
    if (this.remotePlayers.has(peer.id)) return;
    const skinSpec = CHARACTER_SKINS[peer.characterSkin] ?? CHARACTER_SKINS.vanguard_cobalt;
    const armorNum = parseInt(skinSpec.armorHex.replace('#', ''), 16) || 0x162032;
    const accentNum = parseInt(skinSpec.accentHex.replace('#', ''), 16) || 0x38bdf8;
    const visorNum = parseInt(skinSpec.accentHex.replace('#', ''), 16) || 0x22d3ee;
    const spawn = this.pickBestSpawn(this.playerPos);

    const entity = createBotEntity(
      {
        id: peer.id,
        name: peer.name,
        colorHex: peer.color || skinSpec.accentHex,
        colorNum: accentNum,
        weapon: peer.weapon in WEAPONS ? peer.weapon : 'pulse_smg',
        skill: 0.9,
      },
      spawn,
      this.scene,
      {
        armor: armorNum,
        accent: accentNum,
        visor: visorNum,
        hitboxKey: 'remotePeerId',
      }
    );
    entity.health = 100;
    entity.maxHealth = 100;
    entity.shield = 0;

    this.remotePlayers.set(peer.id, {
      id: peer.id,
      name: peer.name,
      color: peer.color || skinSpec.accentHex,
      characterSkin: peer.characterSkin,
      entity,
      targetPos: spawn.clone(),
      targetYaw: 0,
      sliding: false,
      reloading: false,
    });
  }

  private registerMultiplayerSession(session: MultiplayerMatchSession) {
    for (const peer of session.peers) {
      if (peer.id !== session.localPeerId) {
        this.spawnRemotePlayer(peer);
      }
    }

    session.setHandlers({
      onRemoteState: (msg) => {
        const peerId = typeof msg.peerId === 'string' ? msg.peerId : '';
        if (!peerId || peerId === session.localPeerId) return;
        let rp = this.remotePlayers.get(peerId);
        if (!rp) {
          this.spawnRemotePlayer({
            id: peerId,
            name: typeof msg.name === 'string' ? msg.name : 'OPERATOR',
            weapon: (typeof msg.weapon === 'string' && msg.weapon in WEAPONS
              ? msg.weapon
              : 'pulse_smg') as WeaponId,
            characterSkin: (typeof msg.characterSkin === 'string' &&
            msg.characterSkin in CHARACTER_SKINS
              ? msg.characterSkin
              : 'vanguard_cobalt') as CharacterSkinId,
            color: typeof msg.color === 'string' ? msg.color : '#38bdf8',
            isHost: peerId === session.hostId,
          });
          rp = this.remotePlayers.get(peerId);
        }
        if (!rp) return;

        const e = rp.entity;
        rp.targetPos.set(
          typeof msg.x === 'number' ? msg.x : e.pos.x,
          typeof msg.y === 'number' ? msg.y : e.pos.y,
          typeof msg.z === 'number' ? msg.z : e.pos.z
        );
        if (rp.targetPos.distanceTo(e.pos) > 12) {
          e.pos.copy(rp.targetPos);
        }
        e.vel.set(
          typeof msg.vx === 'number' ? msg.vx : 0,
          typeof msg.vy === 'number' ? msg.vy : 0,
          typeof msg.vz === 'number' ? msg.vz : 0
        );
        rp.targetYaw = typeof msg.yaw === 'number' ? msg.yaw : rp.targetYaw;
        rp.sliding = Boolean(msg.sliding);
        rp.reloading = Boolean(msg.reloading);
        e.alive = msg.alive !== false;
        e.group.visible = e.alive;
        e.health = typeof msg.health === 'number' ? msg.health : e.health;
        e.maxHealth = typeof msg.maxHealth === 'number' ? msg.maxHealth : e.maxHealth;
        e.shield = typeof msg.shield === 'number' ? msg.shield : e.shield;
        e.kills = typeof msg.kills === 'number' ? msg.kills : e.kills;
        e.deaths = typeof msg.deaths === 'number' ? msg.deaths : e.deaths;
        e.score = typeof msg.score === 'number' ? msg.score : e.score;
        e.damageDealt = typeof msg.damageDealt === 'number' ? msg.damageDealt : e.damageDealt;
        if (typeof msg.weapon === 'string' && msg.weapon in WEAPONS) {
          e.weapon = msg.weapon as WeaponId;
        }
      },

      onRemoteFire: (msg) => {
        const peerId = typeof msg.peerId === 'string' ? msg.peerId : '';
        const rp = this.remotePlayers.get(peerId);
        if (rp) {
          rp.entity.fireAnimTimer = 0.14;
        }
        const sx = typeof msg.sx === 'number' ? msg.sx : 0;
        const sy = typeof msg.sy === 'number' ? msg.sy : 1.4;
        const sz = typeof msg.sz === 'number' ? msg.sz : 0;
        const ex = typeof msg.ex === 'number' ? msg.ex : sx;
        const ey = typeof msg.ey === 'number' ? msg.ey : sy;
        const ez = typeof msg.ez === 'number' ? msg.ez : sz;
        const tracerColor = typeof msg.tracerColor === 'string' ? msg.tracerColor : '#38bdf8';
        const start = new THREE.Vector3(sx, sy, sz);
        const end = new THREE.Vector3(ex, ey, ez);
        this.spawnTracer(start, end, tracerColor, 1.25, 0.1);
        this.spawnTracer(start, end, '#ffffff', 0.45, 0.08);
        this.spawnSparks(start, new THREE.Color(tracerColor).getHex(), 3);
      },

      onIncomingDamage: (msg) => {
        const dmg = typeof msg.damage === 'number' ? msg.damage : 20;
        const attackerName = typeof msg.attackerName === 'string' ? msg.attackerName : 'OPPONENT';
        const weaponName = typeof msg.weaponName === 'string' ? msg.weaponName : 'Rifle';
        const weaponId =
          typeof msg.weaponId === 'string' && msg.weaponId in WEAPONS
            ? (msg.weaponId as WeaponId)
            : undefined;
        const attackerPos = new THREE.Vector3(
          typeof msg.attackerX === 'number' ? msg.attackerX : this.playerPos.x,
          typeof msg.attackerY === 'number' ? msg.attackerY : this.playerPos.y,
          typeof msg.attackerZ === 'number' ? msg.attackerZ : this.playerPos.z + 4
        );
        this.applyDamageToPlayer(dmg, attackerPos, attackerName, weaponName, weaponId, true);
      },

      onHitConfirmed: (msg) => {
        const killed = Boolean(msg.killed);
        const headshot = Boolean(msg.headshot);
        const shielded = Boolean(msg.shielded);
        const dmg = typeof msg.damage === 'number' ? msg.damage : 0;
        const targetName = typeof msg.targetName === 'string' ? msg.targetName : 'OPPONENT';

        this.shotsHit++;
        this.playerDamageDealt += dmg;
        this.onChallengeEvent?.({ damage: dmg });
        this.hitmarkerType = killed ? 'kill' : headshot ? 'head' : shielded ? 'shield' : 'body';
        this.hitmarkerAge = 0;
        this.hitmarkerSeq++;
        soundEngine.playHitmarker(headshot);

        if (killed) {
          this.playerKills++;
          this.streakCount++;
          this.bestStreak = Math.max(this.bestStreak, this.streakCount);
          if (this.powerUpCooldown > 0) {
            this.powerUpCooldown = Math.max(0, this.powerUpCooldown - 3.0);
          }
          const pts = 100 + (headshot ? 25 : 0) + (this.playerInsideZone ? 50 : 0);
          this.playerScore += pts;
          this.elimBanner = { victim: targetName, points: pts, headshot };
          this.elimBannerTimer = 2.2;
          if (this.streakCount >= 2) {
            const labels = ['', '', 'DOUBLE KILL', 'TRIPLE KILL', 'QUADRA KILL', 'UNSTOPPABLE'];
            this.streakBanner = labels[Math.min(this.streakCount, 5)] || `${this.streakCount}X STREAK`;
            this.streakBannerTimer = 2.4;
          }
          soundEngine.playKillConfirm(this.streakCount);
        }
        this.emitHudSnapshot();
      },

      onRemoteKill: (msg) => {
        const killerName = typeof msg.killerName === 'string' ? msg.killerName : 'OPPONENT';
        const victimName = typeof msg.victimName === 'string' ? msg.victimName : 'OPPONENT';
        const killerIsPlayer = msg.killerId === session.localPeerId;
        const victimIsPlayer = msg.victimId === session.localPeerId;
        const weaponName = typeof msg.weaponName === 'string' ? msg.weaponName : 'Rifle';
        const weaponId =
          typeof msg.weaponId === 'string' && msg.weaponId in WEAPONS
            ? (msg.weaponId as WeaponId)
            : undefined;
        const headshot = Boolean(msg.headshot);
        this.pushKillFeed(
          killerName,
          killerIsPlayer,
          victimName,
          victimIsPlayer,
          weaponName,
          headshot,
          weaponId
        );
      },

      onRemoteBotsState: (msg) => {
        if (session.isHost || !Array.isArray(msg.bots)) return;
        for (const item of msg.bots as Array<Record<string, unknown>>) {
          const id = typeof item.id === 'string' ? item.id : '';
          const bot = this.bots.find((b) => b.id === id);
          if (!bot) continue;
          bot.pos.set(
            typeof item.x === 'number' ? item.x : bot.pos.x,
            typeof item.y === 'number' ? item.y : bot.pos.y,
            typeof item.z === 'number' ? item.z : bot.pos.z
          );
          bot.yaw = typeof item.yaw === 'number' ? item.yaw : bot.yaw;
          bot.alive = item.alive !== false;
          bot.health = typeof item.health === 'number' ? item.health : bot.health;
          bot.shield = typeof item.shield === 'number' ? item.shield : bot.shield;
          bot.kills = typeof item.kills === 'number' ? item.kills : bot.kills;
          bot.deaths = typeof item.deaths === 'number' ? item.deaths : bot.deaths;
          bot.score = typeof item.score === 'number' ? item.score : bot.score;
          bot.group.visible = bot.alive;
          bot.group.position.copy(bot.pos);
          bot.group.rotation.y = bot.yaw;
        }
      },

      onRemoteBotHit: (msg) => {
        if (!session.isHost) return;
        const botId = typeof msg.botId === 'string' ? msg.botId : '';
        const bot = this.bots.find((b) => b.id === botId);
        if (!bot || !bot.alive) return;
        const attackerId = typeof msg.attackerId === 'string' ? msg.attackerId : 'remote';
        const attackerName = typeof msg.attackerName === 'string' ? msg.attackerName : 'OPPONENT';
        const dmg = typeof msg.damage === 'number' ? msg.damage : 20;
        const headshot = Boolean(msg.headshot);
        const weaponName = typeof msg.weaponName === 'string' ? msg.weaponName : 'Rifle';
        const weaponId =
          typeof msg.weaponId === 'string' && msg.weaponId in WEAPONS
            ? (msg.weaponId as WeaponId)
            : undefined;
        this.applyDamageToBot(
          bot,
          dmg,
          attackerId,
          attackerName,
          false,
          weaponName,
          headshot,
          bot.pos.clone().add(new THREE.Vector3(0, 1.1, 0)),
          weaponId
        );
      },

      onPeerLeft: (peerId, newHostId) => {
        session.hostId = newHostId;
        session.isHost = newHostId === session.localPeerId;
        const rp = this.remotePlayers.get(peerId);
        if (rp) {
          this.scene.remove(rp.entity.group);
          this.remotePlayers.delete(peerId);
        }
      },

      onPeerJoined: (peer) => {
        if (peer.id !== session.localPeerId) {
          this.spawnRemotePlayer(peer);
        }
      },
    });
  }

  private spawnBots(configs: BotConfig[]) {
    this.bots.forEach((b) => this.scene.remove(b.group));
    this.bots = [];

    for (let i = 0; i < configs.length; i++) {
      const base = configs[i];
      const cfg: BotConfig = {
        ...base,
        id: `${base.id}_${i}`,
      };
      const sp = this.arena.spawnPoints[(i + 1) % this.arena.spawnPoints.length];
      const bot = createBotEntity(cfg, sp, this.scene, {
        difficulty: this.settings.difficulty,
      });
      this.bots.push(bot);
    }
  }

  private pickBestSpawn(excludePos?: THREE.Vector3): THREE.Vector3 {
    let best = this.arena.spawnPoints[0];
    let bestScore = -Infinity;
    for (const sp of this.arena.spawnPoints) {
      let minEnemyDist = Infinity;
      if (excludePos) {
        minEnemyDist = Math.min(minEnemyDist, sp.distanceTo(excludePos));
      }
      for (const b of this.bots) {
        if (b.alive) minEnemyDist = Math.min(minEnemyDist, sp.distanceTo(b.pos));
      }
      const score = minEnemyDist + Math.random() * 5;
      if (score > bestScore) {
        bestScore = score;
        best = sp;
      }
    }
    return best.clone();
  }

  private respawnPlayer() {
    const sp = this.pickBestSpawn();
    this.playerPos.copy(sp);
    this.playerVel.set(0, 0, 0);
    // Face arena center on spawn
    this.playerYaw = Math.atan2(sp.x, sp.z);
    this.playerPitch = 0;
    this.playerHealth = this.playerMaxHealth;
    this.playerShield = 0;
    this.playerAlive = true;
    this.playerRespawnTimer = 0;
    this.killerName = null;
    this.killerWeapon = null;
    this.slideTimer = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.activePowerUps = {};
    this.powerUpCooldown = 0;
    this.ammo = FpsGameEngine.buildFullAmmoMap();
    this.eyeHeight = 1.72;
    this.airJumpsLeft = this.maxAirJumps;
    this.isWallRunning = false;
    this.wallRunSide = null;
    this.wallRunSurface = null;
    this.wallRunCooldowns.clear();
    this.recoilOffsetPitch = 0;
    this.recoilOffsetYaw = 0;
    this.recoilVelPitch = 0;
    this.recoilVelYaw = 0;
    this.screenShakeTrauma = 0;
    this.shakeRollPunch = 0;
    this.fireFovPunch = 0;
    this.crosshairRecoilSpread = 0;
    this.currentWeapon = this.availableWeapons[0] ?? 'pulse_smg';
    this.prevWeapon = this.availableWeapons[1] ?? this.currentWeapon;
    this.weaponRig.setActiveWeapon(this.currentWeapon, this.getWeaponSkin(this.currentWeapon));
  }

  private addScreenShake(trauma: number, rollKick = 0, fovPunch = 0) {
    this.screenShakeTrauma = Math.min(1.0, this.screenShakeTrauma + trauma);
    this.shakeRollPunch = THREE.MathUtils.clamp(this.shakeRollPunch + rollKick, -0.065, 0.065);
    this.fireFovPunch = THREE.MathUtils.clamp(this.fireFovPunch + fovPunch, 0, 5.2);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;

    if (e.code === 'Escape') {
      if (this.phase === 'playing' && !this.pointerLocked) {
        this.pauseMatch();
      }
      return;
    }

    if (this.phase === 'loadout') {
      if (e.code === 'KeyE' || e.code === 'KeyF') {
        this.characterRig.triggerInspect();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (!this.playerAlive) {
      if (e.code === 'Space' && this.playerRespawnTimer <= 0.35) {
        this.respawnPlayer();
      }
      return;
    }

    // Weapon Switching 1-9 or Q (mapped to player's chosen availableWeapons)
    if (e.code.startsWith('Digit')) {
      const digit = parseInt(e.code.replace('Digit', ''), 10);
      if (digit >= 1 && digit <= 9 && this.availableWeapons[digit - 1]) {
        this.switchWeapon(this.availableWeapons[digit - 1]);
      }
    } else if (e.code === 'KeyQ') this.switchWeapon(this.prevWeapon);
    else if (e.code === 'KeyR') this.startReload();
    else if (e.code === 'KeyE') this.weaponRig.triggerInspect();
    else if (e.code === 'KeyF') this.activateLoadoutPowerUp();
    else if (e.code === 'Space') {
      this.jumpBufferTimer = 0.14;
    } else if (e.code === 'KeyC' || e.code === 'ControlLeft') {
      this.tryStartSlide();
    } else if (e.code === 'KeyP') {
      this.pauseMatch();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (this.phase === 'loadout' && this.loadoutDragActive) {
      this.characterRig.setTurntableYaw(this.characterRig.getTurntableYaw() + e.movementX * 0.01);
      return;
    }
    if (this.phase !== 'playing' || !this.playerAlive) return;
    if (!this.pointerLocked && !this.dragAimActive) return;

    const isRifleOptic =
      this.currentWeapon === 'abyssal_rifle' ||
      WEAPONS[this.currentWeapon].weaponClass === 'Rifle';
    const isScopedOptic =
      this.currentWeapon === 'prism_sniper' ||
      this.currentWeapon === 'hellfire_shotgun' ||
      WEAPONS[this.currentWeapon].weaponClass === 'Sniper';
    const adsMult = this.mouseDownRight
      ? this.currentWeapon === 'hellfire_shotgun'
        ? 0.4
        : isScopedOptic
          ? 0.36
          : isRifleOptic
            ? 0.52
            : 0.56
      : 1.0;
    const assistSlowdown = this.settings.aimAssist ? this.aimAssistFriction : 1.0;
    const sens = 0.0021 * this.settings.sensitivity * adsMult * assistSlowdown;
    this.playerYaw -= e.movementX * sens;
    this.playerPitch -= e.movementY * sens;
    const maxPitch = Math.PI * 0.485;
    this.playerPitch = Math.max(-maxPitch, Math.min(maxPitch, this.playerPitch));
    this.mouseAimActiveTimer = 0.24;
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (this.phase === 'loadout') {
      if (e.target === this.renderer.domElement && e.button === 0) {
        this.loadoutDragActive = true;
      }
      return;
    }
    if (this.phase !== 'playing') return;
    soundEngine.unlock();

    // Click on canvas locks pointer if not locked
    if (e.target === this.renderer.domElement && !this.pointerLocked) {
      this.requestLock();
      this.dragAimActive = true;
    }

    if (e.button === 0) {
      this.mouseDownLeft = true;
      this.semiFireLock = false;
    } else if (e.button === 2) {
      this.mouseDownRight = true;
    }
  };

  private handleMouseUp = (e: MouseEvent) => {
    this.dragAimActive = false;
    this.loadoutDragActive = false;
    if (e.button === 0) {
      this.mouseDownLeft = false;
      this.semiFireLock = false;
    } else if (e.button === 2) {
      this.mouseDownRight = false;
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing' || !this.playerAlive) return;
    if (this.availableWeapons.length <= 1) return;
    const idx = this.availableWeapons.indexOf(this.currentWeapon);
    const dir = e.deltaY > 0 ? 1 : -1;
    const nextIdx = (idx + dir + this.availableWeapons.length) % this.availableWeapons.length;
    this.switchWeapon(this.availableWeapons[nextIdx]);
  };

  private switchWeapon(next: WeaponId) {
    if (next === this.currentWeapon || !this.availableWeapons.includes(next)) return;
    this.prevWeapon = this.currentWeapon;
    this.currentWeapon = next;
    this.reloading = false;
    this.reloadTimer = 0;
    this.swapTimer = this.swapDuration;
    this.weaponRig.setActiveWeapon(next, this.getWeaponSkin(next));
    soundEngine.playWeaponSwitch();
  }

  private getReloadFxColor(wId: WeaponId): number {
    if (wId === 'hellfire_shotgun') return 0xef4444;
    if (wId === 'abyssal_rifle') return 0x22d3ee;
    if (wId === 'prism_sniper') return 0xe879f9;
    return parseInt(WEAPONS[wId].accentHex.replace('#', ''), 16);
  }

  private startReload() {
    const spec = WEAPONS[this.currentWeapon];
    if (this.reloading || this.ammo[this.currentWeapon] >= spec.magSize) return;
    this.reloading = true;
    this.reloadTimer = 0;
    this.weaponRig.triggerReloadStart();
    this.weaponRig.getMuzzleWorldPosition(_vecA);
    this.camera.getWorldDirection(_dir);
    _vecA.addScaledVector(_dir, -0.2);
    this.spawnSparks(_vecA, this.getReloadFxColor(this.currentWeapon), 8);
    soundEngine.playReload(false);
  }

  private tryStartSlide() {
    if (!this.playerGrounded || this.slideTimer > 0 || this.slideCooldown > 0) return;
    const speed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (speed < 5.5) return;

    this.slideTimer = 0.62;
    this.slideCooldown = 0.85;
    const boostMult = this.activePowerUps.overdrive ? 1.35 : 1.0;
    this.slideDir.set(this.playerVel.x, 0, this.playerVel.z).normalize();
    this.playerVel.x = this.slideDir.x * 18.2 * boostMult;
    this.playerVel.z = this.slideDir.z * 18.2 * boostMult;
    soundEngine.playSlide();
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number) {
    this.elapsed += dt;

    // Character & Weapon Loadout 3D Showcase Camera
    if (this.phase === 'loadout') {
      this.characterRig.update(dt, this.elapsed);
      if (!this.loadoutDragActive) {
        // Gentle slow showcase turntable sway when not dragging
        this.characterRig.setTurntableYaw(
          this.characterRig.getTurntableYaw() + Math.sin(this.elapsed * 0.4) * dt * 0.14
        );
      }
      const spot = this.arena.loadoutSpot;
      this.camera.position.set(spot.x - 0.95, spot.y + 1.48, spot.z + 3.55);
      this.camera.lookAt(spot.x - 0.95, spot.y + 1.02, spot.z);
      this.arena.update(dt, this.elapsed, null, 0x38bdf8, true);
      return;
    }

    // Menu & Lobby flyover camera
    if (this.phase === 'menu' || this.phase === 'lobby') {
      const radius = 34;
      const angle = this.elapsed * 0.14;
      this.camera.position.set(
        Math.cos(angle) * radius,
        13.5 + Math.sin(this.elapsed * 0.25) * 2.5,
        Math.sin(angle) * radius
      );
      this.camera.lookAt(0, 2.2, 0);
      this.arena.update(dt, this.elapsed, null, 0x38bdf8);
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    // Match timer
    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      this.endMatch();
      return;
    }

    // Update banners & timers
    this.hitmarkerAge += dt;
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.6);
    if (this.streakBannerTimer > 0) {
      this.streakBannerTimer -= dt;
      if (this.streakBannerTimer <= 0) this.streakBanner = null;
    }
    if (this.elimBannerTimer > 0) {
      this.elimBannerTimer -= dt;
      if (this.elimBannerTimer <= 0) this.elimBanner = null;
    }
    if (this.objectiveBannerTimer > 0) {
      this.objectiveBannerTimer -= dt;
      if (this.objectiveBannerTimer <= 0) this.objectiveBanner = null;
    }
    if (this.challengeBannerTimer > 0) {
      this.challengeBannerTimer -= dt;
      if (this.challengeBannerTimer <= 0) this.challengeBanner = null;
    }

    this.updateControlZone(dt);
    this.updatePlayer(dt);
    this.updateRemotePlayers(dt);
    this.updateBots(dt);
    this.updateProjectiles(dt);
    this.updateVisualEffects(dt);

    if (this.mpSession) {
      this.mpSyncAccum += dt;
      if (this.mpSyncAccum >= 0.05) {
        this.mpSyncAccum = 0;
        this.mpSession.send({
          type: 'player_state',
          x: this.playerPos.x,
          y: this.playerPos.y,
          z: this.playerPos.z,
          vx: this.playerVel.x,
          vy: this.playerVel.y,
          vz: this.playerVel.z,
          yaw: this.playerYaw,
          pitch: this.playerPitch,
          weapon: this.currentWeapon,
          characterSkin: this.settings.characterSkin,
          sliding: this.slideTimer > 0,
          reloading: this.reloading,
          alive: this.playerAlive,
          health: this.playerHealth,
          maxHealth: this.playerMaxHealth,
          shield: this.playerShield,
          heal: this.healBroadcastPending,
        });
        this.healBroadcastPending = false;
      }

      if (this.mpSession.isHost && this.remotePlayers.size > 0) {
        this.mpBotSyncAccum += dt;
        if (this.mpBotSyncAccum >= 0.066) {
          this.mpBotSyncAccum = 0;
          this.mpSession.send({
            type: 'bots_state',
            bots: this.bots.map((b) => ({
              id: b.id,
              x: Math.round(b.pos.x * 100) / 100,
              y: Math.round(b.pos.y * 100) / 100,
              z: Math.round(b.pos.z * 100) / 100,
              yaw: Math.round(b.yaw * 1000) / 1000,
              alive: b.alive,
              health: b.health,
              shield: b.shield,
              kills: b.kills,
              deaths: b.deaths,
              score: b.score,
            })),
          });
        }
      }
    }

    const activeZone = this.settings.mode === 'zone_control' ? this.arena.zoneLocations[this.zoneIndex] : null;
    const zoneColor = this.zoneContested
      ? 0xf59e0b
      : this.zoneHolderId === 'player'
        ? 0x10b981
        : this.zoneHolderId
          ? 0xef4444
          : 0x38bdf8;
    this.arena.update(dt, this.elapsed, activeZone ? activeZone.position : null, zoneColor);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.033) {
      this.hudEmitAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private getPlayerName(): string {
    return resolveOperatorName(this.settings.username);
  }

  private endMatch() {
    this.phase = 'ended';
    this.onPhaseChange('ended');
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    const board = this.buildLeaderboard();
    const won = board[0]?.isPlayer ?? false;
    this.onChallengeEvent?.({ wins: won ? 1 : 0, matches: 1 });
    soundEngine.playMatchEnd(won);
    this.emitHudSnapshot();
  }

  public showChallengeBanner(label: string) {
    this.challengeBanner = label;
    this.challengeBannerTimer = 3.8;
    soundEngine.playObjectivePulse(true);
    this.emitHudSnapshot();
  }

  private activateLoadoutPowerUp() {
    const type = this.settings.selectedPowerUp ?? 'overdrive';
    if ((this.activePowerUps[type] ?? 0) > 0 || this.powerUpCooldown > 0) return;
    this.grantPowerUp('player', type);
    this.weaponRig.triggerReloadComplete();
    this.weaponRig.getMuzzleWorldPosition(_vecA);
    this.camera.getWorldDirection(_dir);
    const col = parseInt(POWERUPS[type].color.replace('#', ''), 16);
    this.spawnShockRing(_vecA, _dir, col, 0.08, 0.72, 0.28);
    this.spawnSparks(_vecA, col, 14);
    this.emitHudSnapshot();
  }

  private grantPowerUp(entityId: string, type: PowerUpType) {
    const spec = POWERUPS[type];
    if (entityId === 'player') {
      this.activePowerUps[type] = spec.duration;
      if (type === 'aegis') {
        this.playerShield = this.playerMaxShield;
      } else if (type === 'blink') {
        this.camera.getWorldDirection(_dir);
        _dir.y = Math.max(0.18, _dir.y * 0.65);
        _dir.normalize();
        this.playerVel.copy(_dir).multiplyScalar(25);
        this.playerVel.y = Math.max(this.playerVel.y, 8.2);
        this.playerGrounded = false;
        this.airJumpsLeft = this.maxAirJumps;
        const fxPos = this.playerPos.clone().add(_vecA.set(0, 0.95, 0));
        this.spawnShockRing(fxPos, _dir, 0xa855f7, 0.3, 2.2, 0.25);
        this.spawnSparks(fxPos, 0xa855f7, 18);
      } else if (type === 'shockwave') {
        this.ammo[this.currentWeapon] = WEAPONS[this.currentWeapon].magSize;
        this.reloading = false;
        this.reloadTimer = 0;
        const blastCenter = this.playerPos.clone().add(_vecA.set(0, 0.95, 0));
        this.spawnShockRing(blastCenter, _up, 0xef4444, 0.3, 10.2, 0.34);
        this.spawnShockRing(blastCenter, _up, 0xfbbf24, 0.2, 7.2, 0.28);
        this.spawnSparks(blastCenter, 0xef4444, 22);
        let anyHit = false;
        let anyKill = false;
        for (const b of this.bots) {
          if (!b.alive) continue;
          const botCenter = new THREE.Vector3(b.pos.x, b.pos.y + 0.95, b.pos.z);
          const dist = botCenter.distanceTo(blastCenter);
          if (dist < 10.5) {
            const falloff = Math.max(0.35, 1 - dist / 10.5);
            const push = botCenter.clone().sub(blastCenter);
            if (push.lengthSq() < 0.0001) push.set(0, 1, 0);
            else push.normalize();
            b.vel.addScaledVector(push, 24 * falloff);
            b.vel.y = Math.max(b.vel.y, 10.5 * falloff) + 2.5 * falloff;
            b.grounded = false;
            const res = this.applyDamageToBot(
              b,
              Math.round(58 * falloff),
              'player',
              this.getPlayerName(),
              true,
              'Nova Pulse',
              false,
              botCenter
            );
            anyHit = true;
            if (res.killed) anyKill = true;
          }
        }
        if (this.mpSession) {
          for (const rp of this.remotePlayers.values()) {
            if (!rp.entity.alive) continue;
            const rpCenter = new THREE.Vector3(rp.entity.pos.x, rp.entity.pos.y + 0.95, rp.entity.pos.z);
            const dist = rpCenter.distanceTo(blastCenter);
            if (dist < 10.5) {
              const falloff = Math.max(0.35, 1 - dist / 10.5);
              this.mpSession.send({
                type: 'player_hit',
                targetId: rp.id,
                damage: Math.round(58 * falloff),
                headshot: false,
                weaponName: 'Nova Pulse',
                weaponId: this.currentWeapon,
              });
              anyHit = true;
            }
          }
        }
        if (anyHit) {
          this.hitmarkerType = anyKill ? 'kill' : 'body';
          this.hitmarkerAge = 0;
          this.hitmarkerSeq++;
          soundEngine.playHitmarker(false);
        }
      } else if (type === 'stim') {
        this.playerHealth = Math.min(this.playerMaxHealth, this.playerHealth + 45);
        this.healBroadcastPending = true;
        this.spawnSparks(this.playerPos.clone().add(_vecA.set(0, 1.1, 0)), 0xec4899, 18);
      }
      soundEngine.playPowerUp(type);
      this.objectiveBanner = `${spec.name.toUpperCase()} ACTIVE`;
      this.objectiveBannerTimer = 2.0;
    } else {
      const bot = this.bots.find((b) => b.id === entityId);
      if (bot) {
        bot.activePowerUps[type] = spec.duration;
        if (type === 'aegis') bot.shield = bot.maxShield;
      }
    }
  }

  private updateControlZone(dt: number) {
    if (this.settings.mode !== 'zone_control') return;

    this.zoneRotateTimer -= dt;
    if (this.zoneRotateTimer <= 0) {
      this.zoneIndex = (this.zoneIndex + 1) % this.arena.zoneLocations.length;
      this.zoneRotateTimer = 40;
      this.objectiveBanner = `ZONE SHIFTED: ${this.arena.zoneLocations[this.zoneIndex].label.toUpperCase()}`;
      this.objectiveBannerTimer = 2.6;
      soundEngine.playObjectivePulse(true);
    }

    const zone = this.arena.zoneLocations[this.zoneIndex];
    const occupants: Array<{ id: string; name: string; isPlayer: boolean }> = [];

    if (
      this.playerAlive &&
      Math.hypot(this.playerPos.x - zone.position.x, this.playerPos.z - zone.position.z) <= zone.radius &&
      Math.abs(this.playerPos.y - zone.position.y) < 2.2
    ) {
      occupants.push({ id: 'player', name: this.getPlayerName(), isPlayer: true });
      this.playerInsideZone = true;
    } else {
      this.playerInsideZone = false;
    }

    for (const b of this.bots) {
      if (
        b.alive &&
        Math.hypot(b.pos.x - zone.position.x, b.pos.z - zone.position.z) <= zone.radius &&
        Math.abs(b.pos.y - zone.position.y) < 2.2
      ) {
        occupants.push({ id: b.id, name: b.name, isPlayer: false });
      }
    }

    for (const rp of this.remotePlayers.values()) {
      if (
        rp.entity.alive &&
        Math.hypot(rp.entity.pos.x - zone.position.x, rp.entity.pos.z - zone.position.z) <= zone.radius &&
        Math.abs(rp.entity.pos.y - zone.position.y) < 2.2
      ) {
        occupants.push({ id: rp.id, name: rp.name, isPlayer: false });
      }
    }

    if (occupants.length === 0) {
      this.zoneContested = false;
      this.zoneHolderId = null;
      this.zoneHolderName = null;
    } else if (occupants.length === 1) {
      this.zoneContested = false;
      this.zoneHolderId = occupants[0].id;
      this.zoneHolderName = occupants[0].name;

      this.zoneTickAccum += dt;
      if (this.zoneTickAccum >= 1.0) {
        this.zoneTickAccum -= 1.0;
        if (occupants[0].isPlayer) {
          this.playerScore += 15;
          this.onChallengeEvent?.({ zoneSeconds: 1 });
          soundEngine.playObjectivePulse(true);
        } else {
          const b = this.bots.find((x) => x.id === occupants[0].id);
          if (b) b.score += 15;
        }
      }
    } else {
      this.zoneContested = true;
      this.zoneHolderId = null;
      this.zoneHolderName = 'CONTESTED';
    }
  }

  private updatePlayer(dt: number) {
    if (!this.playerAlive) {
      this.playerRespawnTimer -= dt;
      if (this.playerRespawnTimer <= 0) {
        this.respawnPlayer();
      }
      // Tilt death camera slightly upward
      this.camera.position.set(this.playerPos.x, this.playerPos.y + 0.55, this.playerPos.z);
      _euler.set(0.35, this.playerYaw, 0.25, 'YXZ');
      this.camera.quaternion.setFromEuler(_euler);
      this.weaponRig.root.visible = false;
      return;
    }

    this.weaponRig.root.visible = true;

    // Power-up countdown & cooldown recharge
    if (this.powerUpCooldown > 0) {
      this.powerUpCooldown = Math.max(0, this.powerUpCooldown - dt);
    }
    POWERUP_ORDER.forEach((p) => {
      const rem = this.activePowerUps[p];
      if (rem !== undefined) {
        if (rem - dt <= 0) {
          delete this.activePowerUps[p];
          if (p === 'aegis') this.playerShield = 0;
          if (p === (this.settings.selectedPowerUp ?? 'overdrive')) {
            this.powerUpCooldown = POWERUPS[p].cooldown;
          }
        } else {
          this.activePowerUps[p] = rem - dt;
        }
      }
    });

    if (this.activePowerUps.stim && this.playerHealth < this.playerMaxHealth) {
      this.playerHealth = Math.min(this.playerMaxHealth, this.playerHealth + 8 * dt);
    }

    // Timers
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    this.mouseAimActiveTimer = Math.max(0, this.mouseAimActiveTimer - dt);
    if (this.swapTimer > 0) this.swapTimer = Math.max(0, this.swapTimer - dt);

    // Reload progress
    const spec = WEAPONS[this.currentWeapon];
    const reloadMult = this.activePowerUps.stim ? 1.45 : this.activePowerUps.precision ? 1.35 : 1.0;
    if (this.reloading) {
      this.reloadTimer += dt * reloadMult;
      if (this.reloadTimer >= spec.reloadTime) {
        this.reloading = false;
        this.reloadTimer = 0;
        this.ammo[this.currentWeapon] = spec.magSize;
        this.weaponRig.triggerReloadComplete();
        this.weaponRig.getMuzzleWorldPosition(_vecA);
        this.camera.getWorldDirection(_dir);
        const fxCol = this.getReloadFxColor(this.currentWeapon);
        this.spawnShockRing(_vecA, _dir, fxCol, 0.05, 0.56, 0.24);
        this.spawnSparks(_vecA, fxCol, this.isAdminWeapon() ? 16 : 10);
        soundEngine.playReload(true);
      }
    }

    // Decay wall-run per-surface cooldowns
    for (const [id, cd] of this.wallRunCooldowns.entries()) {
      if (cd - dt <= 0) this.wallRunCooldowns.delete(id);
      else this.wallRunCooldowns.set(id, cd - dt);
    }

    // Movement input axes
    const forwardInput =
      (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const strafeInput =
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
      (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);

    const isAds = this.mouseDownRight && !this.reloading;
    const wantSprint = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && forwardInput > 0 && !isAds;
    const isSliding = this.slideTimer > 0;
    const isSprinting = wantSprint && !isSliding && !this.isWallRunning;

    const overdriveMult = this.activePowerUps.overdrive
      ? 1.35
      : this.activePowerUps.blink
        ? 1.25
        : this.activePowerUps.stim
          ? 1.2
          : 1.0;
    const moveSpeed = (isAds ? 6.8 : isSprinting ? 13.8 : 9.8) * overdriveMult;

    // Forward & Right basis vectors on XZ plane from yaw
    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);
    _vecA.set(-sinY, 0, -cosY); // Forward
    _vecB.set(cosY, 0, -sinY);  // Right

    _dir.set(0, 0, 0);
    _dir.addScaledVector(_vecA, forwardInput);
    _dir.addScaledVector(_vecB, strafeInput);
    if (_dir.lengthSq() > 0.001) _dir.normalize();

    // Wall-Run Detection (when airborne, moving forward/horizontally near a wall-run surface)
    let activeWall: WallRunSurface | null = null;
    const horizSpeedBefore = Math.hypot(this.playerVel.x, this.playerVel.z);

    if (!this.playerGrounded && !isSliding && (forwardInput > 0 || horizSpeedBefore > 5.2)) {
      const py = this.playerPos.y + 0.9;
      for (let i = 0; i < this.arena.wallRuns.length; i++) {
        const wr = this.arena.wallRuns[i];
        if (this.wallRunCooldowns.has(wr.id)) continue;
        if (
          this.playerPos.x >= wr.minX &&
          this.playerPos.x <= wr.maxX &&
          this.playerPos.z >= wr.minZ &&
          this.playerPos.z <= wr.maxZ &&
          py >= wr.minY - 0.5 &&
          py <= wr.maxY + 0.6
        ) {
          // Ensure player is moving roughly parallel to the wall (not dead-on perpendicular)
          const tangentX = -wr.normalZ;
          const tangentZ = wr.normalX;
          const lookParallel = Math.abs(_vecA.x * tangentX + _vecA.z * tangentZ);
          if (lookParallel > 0.25) {
            activeWall = wr;
            break;
          }
        }
      }
    }

    if (activeWall) {
      if (!this.isWallRunning || this.wallRunSurface?.id !== activeWall.id) {
        this.isWallRunning = true;
        this.wallRunSurface = activeWall;
        this.airJumpsLeft = this.maxAirJumps; // Refresh air jump on wall attach!
        this.playerVel.y = Math.max(this.playerVel.y * 0.45, 1.6);
        soundEngine.playWallAttach();
      }

      // Determine side of wall relative to player's right vector
      const rightDotNormal = _vecB.x * activeWall.normalX + _vecB.z * activeWall.normalZ;
      this.wallRunSide = rightDotNormal > 0 ? 'left' : 'right';

      // Tangent direction aligned with player's forward look
      const tx = -activeWall.normalZ;
      const tz = activeWall.normalX;
      const sign = _vecA.x * tx + _vecA.z * tz >= 0 ? 1 : -1;
      const wallSpeed = 15.2 * overdriveMult;

      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, tx * sign * wallSpeed, 14, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, tz * sign * wallSpeed, 14, dt);
      // Slight gentle pull toward wall surface so player stays locked on curved/long runs
      this.playerVel.x -= activeWall.normalX * 1.4 * dt;
      this.playerVel.z -= activeWall.normalZ * 1.4 * dt;
      // Reduced gravity glide on wall
      this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, -0.55, 5.5, dt);

      this.wallStepAccum += dt * wallSpeed;
      if (this.wallStepAccum >= 2.7) {
        this.wallStepAccum = 0;
        soundEngine.playFootstep(true);
      }
    } else {
      if (this.isWallRunning && this.wallRunSurface) {
        this.wallRunCooldowns.set(this.wallRunSurface.id, 0.35);
      }
      this.isWallRunning = false;
      this.wallRunSide = null;
      this.wallRunSurface = null;

      if (isSliding) {
        this.slideTimer = Math.max(0, this.slideTimer - dt);
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, _dir.x * 7.5, 2.1, dt);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, _dir.z * 7.5, 2.1, dt);
      } else {
        const accel = this.playerGrounded ? 18 : 7.5;
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, _dir.x * moveSpeed, accel, dt);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, _dir.z * moveSpeed, accel, dt);
      }
    }

    // Jump / Wall-Jump / Double-Jump handling
    if (this.jumpBufferTimer > 0) {
      if (this.isWallRunning && this.wallRunSurface) {
        // Wall-Jump! Kick off the wall normal + upward boost
        const wr = this.wallRunSurface;
        this.wallRunCooldowns.set(wr.id, 0.42);
        this.playerVel.y = 9.4;
        this.playerVel.x += wr.normalX * 8.4;
        this.playerVel.z += wr.normalZ * 8.4;
        this.isWallRunning = false;
        this.wallRunSide = null;
        this.wallRunSurface = null;
        this.airJumpsLeft = this.maxAirJumps;
        this.jumpBufferTimer = 0;
        soundEngine.playJump(false);
      } else if (this.playerGrounded || this.coyoteTimer > 0) {
        // Ground Jump / Slide-Hop
        this.playerVel.y = 9.0;
        if (isSliding) {
          this.slideTimer = 0;
          this.playerVel.x *= 1.14;
          this.playerVel.z *= 1.14;
        }
        this.playerGrounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        soundEngine.playJump(false);
      } else if (this.airJumpsLeft > 0) {
        // Double-Jump!
        this.airJumpsLeft--;
        this.slideTimer = 0;
        this.playerVel.y = 9.2;
        if (_dir.lengthSq() > 0.01) {
          const boost = 11.8 * overdriveMult;
          this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, _dir.x * boost, 0.65);
          this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, _dir.z * boost, 0.65);
        }
        this.jumpBufferTimer = 0;
        soundEngine.playDoubleJump();
      }
    }

    // Gravity (skipped during active wall-run where vertical glide is controlled above)
    if (!this.isWallRunning) {
      this.playerVel.y -= 23.0 * dt;
    }

    const wasGrounded = this.playerGrounded;
    const { grounded, hitJumpPad } = resolveEntityPhysics(
      this.playerPos,
      this.playerVel,
      0.46,
      isSliding ? 1.05 : 1.8,
      this.arena,
      dt
    );
    this.playerGrounded = grounded;
    if (grounded) {
      this.coyoteTimer = 0.12;
      this.airJumpsLeft = this.maxAirJumps;
      if (this.isWallRunning) {
        this.isWallRunning = false;
        this.wallRunSide = null;
        this.wallRunSurface = null;
      }
    }
    if (!wasGrounded && grounded) {
      soundEngine.playFootstep(true);
    }
    if (hitJumpPad) {
      this.airJumpsLeft = this.maxAirJumps;
      soundEngine.playJump(true);
    }

    // Footstep cadence
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.playerGrounded && !isSliding && horizSpeed > 2.2) {
      this.footstepAccum += dt * horizSpeed;
      if (this.footstepAccum >= 3.2) {
        this.footstepAccum = 0;
        soundEngine.playFootstep(isSprinting);
      }
    }

    // Smooth camera height, roll, FOV, and recoil recovery
    const targetEye = isSliding ? 0.92 : 1.72;
    this.eyeHeight = THREE.MathUtils.damp(this.eyeHeight, targetEye, 16, dt);

    let targetRoll = -strafeInput * 0.02;
    if (isSliding) targetRoll = -0.055;
    else if (this.wallRunSide === 'left') targetRoll = -0.185;
    else if (this.wallRunSide === 'right') targetRoll = 0.185;
    this.cameraRoll = THREE.MathUtils.damp(this.cameraRoll, targetRoll, 13, dt);

    const baseFov = this.settings.fov;
    let targetFov = baseFov;
    if (isAds) {
      targetFov = spec.adsFov;
    } else if (
      isSliding ||
      this.isWallRunning ||
      this.activePowerUps.overdrive ||
      this.activePowerUps.blink
    ) {
      targetFov = baseFov + 9.5;
    } else if (isSprinting) {
      targetFov = baseFov + 5.5;
    }
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 14, dt);
    this.fireFovPunch = THREE.MathUtils.damp(this.fireFovPunch, 0, 22, dt);
    const effectiveFov = this.currentFov + this.fireFovPunch;
    if (Math.abs(this.camera.fov - effectiveFov) > 0.03) {
      this.camera.fov = effectiveFov;
      this.camera.updateProjectionMatrix();
    }

    // Second-order spring recovery for camera recoil kick (instant punch + tight recovery)
    const rdt = Math.min(0.035, dt);
    const camSpringK = 195;
    const camSpringC = 23;
    this.recoilVelPitch += (-camSpringK * this.recoilOffsetPitch - camSpringC * this.recoilVelPitch) * rdt;
    this.recoilOffsetPitch += this.recoilVelPitch * rdt;
    this.recoilVelYaw += (-camSpringK * this.recoilOffsetYaw - camSpringC * this.recoilVelYaw) * rdt;
    this.recoilOffsetYaw += this.recoilVelYaw * rdt;
    this.crosshairRecoilSpread = THREE.MathUtils.damp(this.crosshairRecoilSpread, 0, 12, dt);

    // Trauma-based multi-harmonic screen shake + roll punch decay
    this.screenShakeTrauma = Math.max(0, this.screenShakeTrauma - dt * 2.55);
    this.shakeRollPunch = THREE.MathUtils.damp(this.shakeRollPunch, 0, 18, dt);
    this.shakePhase += dt * 54;
    const shakeMag = this.screenShakeTrauma * this.screenShakeTrauma;
    const shakePitch =
      shakeMag * (Math.sin(this.shakePhase * 1.15) * 0.015 + Math.cos(this.shakePhase * 2.35) * 0.007);
    const shakeYaw =
      shakeMag * (Math.cos(this.shakePhase * 1.37 + 1.1) * 0.013 + Math.sin(this.shakePhase * 2.61) * 0.006);
    const shakeRoll =
      shakeMag * (Math.sin(this.shakePhase * 1.73 + 2.4) * 0.018);

    // Subtle player-only aim assist (friction + soft rotational tracking)
    this.applyPlayerAimAssist(dt, isAds);

    // Apply camera transform with recoil & trauma screen shake
    _euler.set(
      this.playerPitch + this.recoilOffsetPitch + shakePitch,
      this.playerYaw + this.recoilOffsetYaw + shakeYaw,
      this.cameraRoll + this.shakeRollPunch + shakeRoll,
      'YXZ'
    );
    this.camera.quaternion.setFromEuler(_euler);

    if (shakeMag > 0.0005) {
      _vecA.set(
        Math.sin(this.shakePhase * 1.9 + 0.7) * 0.036 * shakeMag,
        Math.cos(this.shakePhase * 2.2 + 1.9) * 0.032 * shakeMag,
        shakeMag * 0.045
      );
      _vecA.applyQuaternion(this.camera.quaternion);
      this.camera.position.set(
        this.playerPos.x + _vecA.x,
        this.playerPos.y + this.eyeHeight + _vecA.y,
        this.playerPos.z + _vecA.z
      );
    } else {
      this.camera.position.set(
        this.playerPos.x,
        this.playerPos.y + this.eyeHeight,
        this.playerPos.z
      );
    }

    // Firing logic
    if (this.mouseDownLeft && this.swapTimer <= 0 && !this.reloading) {
      if (spec.fireMode === 'auto' || !this.semiFireLock) {
        if (this.fireCooldown <= 0) {
          this.firePlayerWeapon(isAds);
          if (spec.fireMode !== 'auto') {
            this.semiFireLock = true;
          }
        }
      }
    }

    // Update 3D weapon viewmodel
    this.weaponRig.update(dt, this.elapsed, {
      speed: horizSpeed,
      grounded: this.playerGrounded,
      isSprinting,
      isSliding,
      wallRunSide: this.wallRunSide,
      isAds,
      reloading: this.reloading,
      reloadProgress: this.reloading ? this.reloadTimer / spec.reloadTime : 0,
      swapProgress: 1 - this.swapTimer / this.swapDuration,
    });
  }

  private firePlayerWeapon(isAds: boolean) {
    const spec = WEAPONS[this.currentWeapon];
    if (this.ammo[this.currentWeapon] <= 0) {
      this.startReload();
      return;
    }

    this.ammo[this.currentWeapon]--;
    this.shotsFired++;
    const rateMult = this.activePowerUps.overdrive
      ? 1.22
      : this.activePowerUps.shockwave
        ? 1.15
        : 1.0;
    this.fireCooldown = 1 / (spec.fireRate * rateMult);

    this.weaponRig.triggerFire(isAds);
    soundEngine.playWeaponFire(this.currentWeapon, 0.96 + Math.random() * 0.08);

    // Recoil kick + camera trauma screen shake + FOV impact punch
    const recoilScale = isAds ? 0.62 : 1.0;
    this.recoilDirSign = -this.recoilDirSign;
    const yawKick = ((Math.random() - 0.5) * 0.8 + this.recoilDirSign * 0.35) * spec.recoilYaw * recoilScale;
    const pitchKick = spec.recoilPitch * recoilScale;
    this.recoilOffsetPitch = Math.min(0.16, this.recoilOffsetPitch + pitchKick * 0.72);
    this.recoilOffsetYaw = THREE.MathUtils.clamp(this.recoilOffsetYaw + yawKick * 0.72, -0.09, 0.09);
    this.recoilVelPitch = Math.min(1.8, this.recoilVelPitch + pitchKick * 11.5);
    this.recoilVelYaw += yawKick * 10.5;

    const wc = spec.weaponClass;
    const adsShakeScale = isAds ? 0.72 : 1.0;
    let baseTrauma = 0.22;
    let baseFovKick = 0.85;
    let baseRollKick = 0.009;
    let spreadKick = 11;
    if (this.currentWeapon === 'hellfire_shotgun' || this.currentWeapon === 'prism_sniper') {
      baseTrauma = 0.6;
      baseFovKick = 2.65;
      baseRollKick = 0.025;
      spreadKick = 20;
    } else if (wc === 'Launcher') {
      baseTrauma = 0.62;
      baseFovKick = 2.8;
      baseRollKick = 0.024;
      spreadKick = 20;
    } else if (wc === 'Sniper') {
      baseTrauma = 0.54;
      baseFovKick = 2.25;
      baseRollKick = 0.021;
      spreadKick = 18;
    } else if (wc === 'Shotgun') {
      baseTrauma = 0.5;
      baseFovKick = 2.05;
      baseRollKick = 0.021;
      spreadKick = 18;
    } else if (wc === 'Rifle' || this.currentWeapon === 'abyssal_rifle') {
      baseTrauma = 0.29;
      baseFovKick = 1.15;
      baseRollKick = 0.012;
      spreadKick = 13;
    }
    this.addScreenShake(
      baseTrauma * adsShakeScale,
      this.recoilDirSign * baseRollKick * adsShakeScale * (0.75 + Math.random() * 0.5),
      baseFovKick * adsShakeScale
    );
    this.crosshairRecoilSpread = Math.min(34, this.crosshairRecoilSpread + spreadKick);

    this.camera.updateMatrixWorld();
    const muzzlePos = this.weaponRig.getMuzzleWorldPosition(_vecC.clone());
    const dmgMult = this.activePowerUps.precision
      ? 1.25
      : this.activePowerUps.shockwave
        ? 1.2
        : 1.0;

    if (spec.fireMode === 'projectile') {
      // Launch Nova plasma orb
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      const projMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const projMesh = new THREE.Mesh(this.projGeo, projMat);
      const startPos = this.camera.position.clone().addScaledVector(forward, 0.75);
      projMesh.position.copy(startPos);
      this.scene.add(projMesh);

      this.projectiles.push({
        ownerId: 'player',
        ownerName: this.getPlayerName(),
        ownerIsPlayer: true,
        weapon: this.currentWeapon,
        pos: startPos,
        vel: forward.clone().multiplyScalar(spec.projectileSpeed || 44),
        damage: spec.damage * dmgMult,
        splashRadius: spec.splashRadius || 4.8,
        age: 0,
        mesh: projMesh,
      });
      this.spawnShockRing(muzzlePos, forward, 0xf97316, 0.14, 0.85, 0.18);
      this.spawnShockRing(muzzlePos, forward, 0xfef08a, 0.08, 0.48, 0.13);
      this.spawnSparks(muzzlePos, 0xfbbf24, 7);
    } else {
      // Hitscan raycast (supports multi-pellet shotgun)
      const spread = this.activePowerUps.precision
        ? 0.0005
        : isAds
          ? spec.spreadAds
          : spec.spreadHip;

      // Collect all alive bot + remote human operator hitboxes
      const hitboxes: THREE.Object3D[] = [];
      for (const b of this.bots) {
        if (b.alive) {
          hitboxes.push(b.headHitbox, b.bodyHitbox);
        }
      }
      for (const rp of this.remotePlayers.values()) {
        if (rp.entity.alive) {
          hitboxes.push(rp.entity.headHitbox, rp.entity.bodyHitbox);
        }
      }

      let anyHit = false;
      let anyHeadshot = false;
      let anyShield = false;
      let anyKill = false;

      const isCrazyAimbot =
        this.settings.adminUnlocked && this.settings.adminAimbot && this.isAdminWeapon();

      let aimbotHeadPos: THREE.Vector3 | null = null;
      if (isCrazyAimbot) {
        _dir.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
        let bestAimbotTarget: BotEntity | null = null;
        let bestAimbotAngle = Math.PI;
        const bestHeadPos = new THREE.Vector3();
        const camPos = this.camera.position;

        const aimbotPool: BotEntity[] = [...this.bots];
        for (const rp of this.remotePlayers.values()) {
          aimbotPool.push(rp.entity);
        }

        for (const b of aimbotPool) {
          if (!b.alive) continue;
          b.headHitbox.getWorldPosition(_vecA);
          const dist = camPos.distanceTo(_vecA);
          if (dist < 0.8 || dist > spec.range) continue;
          _vecB.copy(_vecA).sub(camPos).divideScalar(dist);
          const angle = Math.acos(Math.min(1, Math.max(-1, _dir.dot(_vecB))));
          if (angle < bestAimbotAngle && hasLineOfSight(camPos, _vecA, this.arena.raycastMeshes)) {
            bestAimbotAngle = angle;
            bestAimbotTarget = b;
            bestHeadPos.copy(_vecA);
          }
        }

        if (bestAimbotTarget) {
          aimbotHeadPos = bestHeadPos;
          const dx = bestHeadPos.x - camPos.x;
          const dy = bestHeadPos.y - camPos.y;
          const dz = bestHeadPos.z - camPos.z;
          const horiz = Math.max(0.001, Math.hypot(dx, dz));
          this.playerYaw = Math.atan2(-dx, -dz);
          this.playerPitch = Math.max(
            -Math.PI * 0.485,
            Math.min(Math.PI * 0.485, Math.atan2(dy, horiz))
          );
          this.aimbotLockedName = bestAimbotTarget.name;
        }
      }

      for (let p = 0; p < spec.pellets; p++) {
        if (aimbotHeadPos) {
          _dir.copy(aimbotHeadPos).sub(this.camera.position).normalize();
        } else {
          _dir.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
          _dir.x += (Math.random() - 0.5) * spread * 2;
          _dir.y += (Math.random() - 0.5) * spread * 2;
          _dir.z += (Math.random() - 0.5) * spread * 2;
          _dir.normalize();
        }

        _raycaster.set(this.camera.position, _dir);
        _raycaster.near = 0.1;
        _raycaster.far = spec.range;

        const worldHits = _raycaster.intersectObjects(this.arena.raycastMeshes, false);
        const botHits = _raycaster.intersectObjects(hitboxes, false);

        const worldDist = worldHits.length > 0 ? worldHits[0].distance : spec.range;
        let botHit = botHits.length > 0 && botHits[0].distance < worldDist ? botHits[0] : null;

        // Enhanced player-only shot magnetism (never used by AI)
        if (!botHit && this.settings.aimAssist) {
          const magAngle = this.isAdminWeapon() ? 0.036 : isAds ? 0.064 : 0.052;
          let bestMagBot: BotEntity | null = null;
          let bestMagAngle = magAngle;
          let bestAimY = 1.28;
          const camPos = this.camera.position;

          for (const b of this.bots) {
            if (!b.alive) continue;
            // Check both head and upper-chest center so head-level near-misses reward headshots
            b.headHitbox.getWorldPosition(_vecA);
            const distHead = camPos.distanceTo(_vecA);
            if (distHead >= 1.0 && distHead <= Math.min(spec.range, worldDist + 0.5)) {
              _vecB.copy(_vecA).sub(camPos).divideScalar(distHead);
              const headAngle = Math.acos(Math.min(1, Math.max(-1, _dir.dot(_vecB))));
              if (
                headAngle < bestMagAngle &&
                hasLineOfSight(camPos, _vecA, this.arena.raycastMeshes)
              ) {
                bestMagAngle = headAngle;
                bestMagBot = b;
                bestAimY = _vecA.y - b.pos.y;
              }
            }

            _vecA.set(b.pos.x, b.pos.y + 1.22, b.pos.z);
            const dist = camPos.distanceTo(_vecA);
            if (dist < 1.0 || dist > Math.min(spec.range, worldDist + 0.5)) continue;
            _vecB.copy(_vecA).sub(camPos).divideScalar(dist);
            const angle = Math.acos(Math.min(1, Math.max(-1, _dir.dot(_vecB))));
            if (angle < bestMagAngle && hasLineOfSight(camPos, _vecA, this.arena.raycastMeshes)) {
              bestMagAngle = angle;
              bestMagBot = b;
              bestAimY = 1.22;
            }
          }

          if (bestMagBot) {
            _vecA.set(bestMagBot.pos.x, bestMagBot.pos.y + bestAimY, bestMagBot.pos.z);
            _dir.copy(_vecA).sub(this.camera.position).normalize();
            _raycaster.set(this.camera.position, _dir);
            const magHits = _raycaster.intersectObjects(
              [bestMagBot.headHitbox, bestMagBot.bodyHitbox],
              false
            );
            if (magHits.length > 0 && magHits[0].distance < worldDist) {
              botHit = magHits[0];
            }
          }
        }

        let endPoint: THREE.Vector3;
        const shotDir = _dir.clone();
        if (botHit) {
          endPoint = botHit.point.clone();
          const hitMeta = botHit.object.userData as {
            botId?: string;
            remotePeerId?: string;
            isHead: boolean;
          };
          const isHead = Boolean(hitMeta.isHead);
          const rawDmg = Math.round(spec.damage * dmgMult * (isHead ? spec.headshotMult : 1));

          if (hitMeta.remotePeerId) {
            const rp = this.remotePlayers.get(hitMeta.remotePeerId);
            if (rp && rp.entity.alive) {
              rp.entity.hitFlashTimer = 0.12;
              this.worldDamageNumbers.push({
                id: this.nextId++,
                worldPos: endPoint.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.35, 0)),
                amount: rawDmg,
                headshot: isHead,
                shielded: rp.entity.shield > 0,
                age: 0,
              });
              this.mpSession?.send({
                type: 'player_hit',
                targetId: rp.id,
                damage: rawDmg,
                headshot: isHead,
                weaponName: spec.shortName,
                weaponId: this.currentWeapon,
              });
              anyHit = true;
              if (isHead) anyHeadshot = true;
              if (rp.entity.shield > 0) anyShield = true;

              const hitColor = isHead ? 0xfbbf24 : rp.entity.shield > 0 ? 0x34d399 : new THREE.Color(spec.tracerColor).getHex();
              this.spawnSparks(endPoint, hitColor, isHead ? 11 : 8);
              this.spawnSparks(endPoint, 0xffffff, 3);
              this.spawnShockRing(endPoint, shotDir, hitColor, 0.09, isHead ? 0.86 : 0.68, 0.16);
            }
          } else if (hitMeta.botId) {
            const bot = this.bots.find((b) => b.id === hitMeta.botId);
            if (bot && bot.alive) {
              if (this.mpSession && !this.mpSession.isHost) {
                bot.hitFlashTimer = 0.1;
                this.worldDamageNumbers.push({
                  id: this.nextId++,
                  worldPos: endPoint.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.35, 0)),
                  amount: rawDmg,
                  headshot: isHead,
                  shielded: bot.shield > 0,
                  age: 0,
                });
                this.mpSession.send({
                  type: 'bot_hit',
                  botId: bot.id,
                  damage: rawDmg,
                  headshot: isHead,
                  weaponName: spec.shortName,
                  weaponId: this.currentWeapon,
                });
                anyHit = true;
                if (isHead) anyHeadshot = true;
                if (bot.shield > 0) anyShield = true;
              } else {
                const res = this.applyDamageToBot(
                  bot,
                  rawDmg,
                  'player',
                  this.getPlayerName(),
                  true,
                  spec.shortName,
                  isHead,
                  endPoint,
                  this.currentWeapon
                );
                anyHit = true;
                if (isHead) anyHeadshot = true;
                if (res.shielded) anyShield = true;
                if (res.killed) anyKill = true;
              }
              if (this.currentWeapon === 'hellfire_shotgun') {
                this.spawnSparks(endPoint, 0xef4444, 5);
                this.spawnSparks(endPoint, 0xf97316, 4);
                this.spawnSparks(endPoint, 0xfde047, 4);
                this.spawnShockRing(endPoint, shotDir, 0xef4444, 0.12, 1.05, 0.22);
                if (p === 0) {
                  this.spawnShockRing(endPoint, shotDir, 0xfbbf24, 0.16, 1.45, 0.26);
                }
              } else if (this.currentWeapon === 'prism_sniper') {
                this.spawnSparks(endPoint, 0xef4444, 4);
                this.spawnSparks(endPoint, 0x22d3ee, 5);
                this.spawnSparks(endPoint, 0xe879f9, 5);
                this.spawnSparks(endPoint, 0xfbbf24, 5);
                this.spawnShockRing(endPoint, shotDir, 0xe879f9, 0.18, 2.1, 0.3);
                this.spawnShockRing(endPoint, shotDir, 0x22d3ee, 0.12, 1.45, 0.24);
              } else if (this.currentWeapon === 'abyssal_rifle') {
                this.spawnSparks(endPoint, 0x22d3ee, 6);
                this.spawnSparks(endPoint, 0x0ea5e9, 5);
                this.spawnSparks(endPoint, 0xe0f2fe, 4);
                this.spawnShockRing(endPoint, shotDir, 0x22d3ee, 0.14, 1.25, 0.22);
                this.spawnShockRing(endPoint, shotDir, 0xbae6fd, 0.08, 0.78, 0.16);
              } else {
                const hitColor = isHead ? 0xfbbf24 : bot.shield > 0 ? 0x34d399 : new THREE.Color(spec.tracerColor).getHex();
                this.spawnSparks(endPoint, hitColor, isHead ? 11 : 8);
                this.spawnSparks(endPoint, 0xffffff, 3);
                this.spawnShockRing(endPoint, shotDir, hitColor, 0.09, isHead ? 0.86 : 0.68, 0.16);
              }
            }
          }
        } else {
          endPoint =
            worldHits.length > 0
              ? worldHits[0].point.clone()
              : this.camera.position.clone().addScaledVector(_dir, spec.range);
          if (worldHits.length > 0) {
            const impactNormal = worldHits[0].face?.normal
              ? worldHits[0].face.normal.clone().transformDirection(worldHits[0].object.matrixWorld)
              : shotDir;
            if (this.currentWeapon === 'hellfire_shotgun') {
              this.spawnSparks(endPoint, 0xef4444, 4);
              this.spawnSparks(endPoint, 0xf59e0b, 4);
              if (p % 2 === 0) {
                this.spawnShockRing(endPoint, impactNormal, 0xef4444, 0.1, 0.85, 0.19);
              }
            } else if (this.currentWeapon === 'prism_sniper') {
              this.spawnSparks(endPoint, 0x22d3ee, 5);
              this.spawnSparks(endPoint, 0xe879f9, 5);
              this.spawnSparks(endPoint, 0xfde047, 4);
              this.spawnShockRing(endPoint, impactNormal, 0xe879f9, 0.16, 1.85, 0.28);
              this.spawnShockRing(endPoint, impactNormal, 0x38bdf8, 0.1, 1.25, 0.22);
            } else if (this.currentWeapon === 'abyssal_rifle') {
              this.spawnSparks(endPoint, 0x06b6d4, 5);
              this.spawnSparks(endPoint, 0xbae6fd, 4);
              this.spawnShockRing(endPoint, impactNormal, 0x06b6d4, 0.12, 1.05, 0.2);
            } else {
              const tracerHex = new THREE.Color(spec.tracerColor).getHex();
              this.spawnSparks(endPoint, 0xe2e8f0, 5);
              this.spawnSparks(endPoint, tracerHex, 3);
              if (p === 0 || spec.weaponClass === 'Sniper') {
                this.spawnShockRing(endPoint, impactNormal, tracerHex, 0.08, spec.weaponClass === 'Sniper' ? 0.82 : 0.56, 0.15);
              }
            }
          }
        }

        if (this.currentWeapon === 'hellfire_shotgun') {
          this.spawnTracer(muzzlePos, endPoint, '#ef4444', 2.4, 0.22);
          this.spawnTracer(muzzlePos, endPoint, '#fef08a', 0.95, 0.16);
          if (p === 0) {
            this.spawnShockRing(muzzlePos, shotDir, 0xef4444, 0.12, 0.72, 0.15);
          }
        } else if (this.currentWeapon === 'prism_sniper') {
          const outerHue = (this.elapsed * 0.95) % 1;
          const secondaryHue = (outerHue + 0.34) % 1;
          const outerColor = '#' + new THREE.Color().setHSL(outerHue, 0.98, 0.6).getHexString();
          const midColor = '#' + new THREE.Color().setHSL(secondaryHue, 0.96, 0.62).getHexString();
          this.spawnTracer(muzzlePos, endPoint, outerColor, 3.2, 0.3);
          this.spawnTracer(muzzlePos, endPoint, midColor, 2.0, 0.25);
          this.spawnTracer(muzzlePos, endPoint, '#ffffff', 1.15, 0.2);
          const nearMid = muzzlePos.clone().lerp(endPoint, 0.12);
          const farMid = muzzlePos.clone().lerp(endPoint, 0.52);
          this.spawnShockRing(nearMid, shotDir, new THREE.Color(outerColor).getHex(), 0.14, 1.15, 0.24);
          this.spawnShockRing(farMid, shotDir, new THREE.Color(midColor).getHex(), 0.16, 1.45, 0.26);
        } else if (this.currentWeapon === 'abyssal_rifle') {
          this.spawnTracer(muzzlePos, endPoint, '#06b6d4', 2.15, 0.16);
          this.spawnTracer(muzzlePos, endPoint, '#e0f2fe', 0.95, 0.12);
          this.spawnShockRing(muzzlePos, shotDir, 0x22d3ee, 0.08, 0.52, 0.12);
        } else {
          const tracerHex = new THREE.Color(spec.tracerColor).getHex();
          const isSniper = spec.weaponClass === 'Sniper';
          const isShotgun = spec.weaponClass === 'Shotgun';
          this.spawnTracer(muzzlePos, endPoint, spec.tracerColor, isSniper ? 1.8 : isShotgun ? 1.35 : 1.25, isSniper ? 0.16 : 0.11);
          this.spawnTracer(muzzlePos, endPoint, '#ffffff', isSniper ? 0.8 : 0.52, isSniper ? 0.12 : 0.085);
          if (isSniper) {
            const nearPt = muzzlePos.clone().lerp(endPoint, 0.18);
            const midPt = muzzlePos.clone().lerp(endPoint, 0.48);
            this.spawnShockRing(nearPt, shotDir, tracerHex, 0.09, 0.72, 0.15);
            this.spawnShockRing(midPt, shotDir, tracerHex, 0.12, 0.98, 0.2);
            this.spawnSparks(muzzlePos, tracerHex, 5);
          } else if (p === 0) {
            this.spawnShockRing(muzzlePos, shotDir, tracerHex, 0.06, isShotgun ? 0.48 : 0.34, 0.1);
            this.spawnSparks(muzzlePos, tracerHex, isShotgun ? 5 : 3);
          }
        }

        if (p === 0 && this.mpSession) {
          this.mpSession.send({
            type: 'player_fire',
            weapon: this.currentWeapon,
            tracerColor: spec.tracerColor,
            sx: muzzlePos.x,
            sy: muzzlePos.y,
            sz: muzzlePos.z,
            ex: endPoint.x,
            ey: endPoint.y,
            ez: endPoint.z,
          });
        }
      }

      if (anyHit) {
        this.shotsHit++;
        this.hitmarkerType = anyKill
          ? 'kill'
          : anyHeadshot
            ? 'head'
            : anyShield
              ? 'shield'
              : 'body';
        this.hitmarkerAge = 0;
        this.hitmarkerSeq++;
        soundEngine.playHitmarker(anyHeadshot);
        this.emitHudSnapshot();
      }
    }

    if (this.ammo[this.currentWeapon] <= 0) {
      this.startReload();
    }
  }

  private updateRemotePlayers(dt: number) {
    for (const rp of this.remotePlayers.values()) {
      const e = rp.entity;
      if (!e.alive) {
        e.group.visible = false;
        continue;
      }
      e.group.visible = true;
      e.pos.lerp(rp.targetPos, Math.min(1, dt * 16));
      e.group.position.copy(e.pos);

      let diff = rp.targetYaw - e.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      e.yaw += diff * Math.min(1, dt * 16);
      e.group.rotation.y = e.yaw;

      e.shieldAura.visible = e.shield > 0;
      if (e.shieldAura.visible) {
        e.shieldAura.rotation.y += dt * 1.6;
      }

      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer -= dt;
        const mat = e.torsoMesh.material as THREE.MeshPhysicalMaterial;
        mat.emissive.setHex(e.hitFlashTimer > 0 ? 0xef4444 : 0x000000);
        mat.emissiveIntensity = e.hitFlashTimer > 0 ? 0.65 : 0;
      }

      const horizSpeed = Math.hypot(e.vel.x, e.vel.z);
      if (rp.sliding) {
        e.bodyGroup.position.y = -0.36;
        e.bodyGroup.rotation.x = 0.38;
      } else {
        e.bodyGroup.position.y = THREE.MathUtils.damp(e.bodyGroup.position.y, 0, 14, dt);
        e.bodyGroup.rotation.x = THREE.MathUtils.damp(e.bodyGroup.rotation.x, 0, 14, dt);
        if (horizSpeed > 1) {
          const swing = Math.sin(this.elapsed * 12) * 0.48;
          e.leftLeg.rotation.x = swing;
          e.rightLeg.rotation.x = -swing;
        } else {
          e.leftLeg.rotation.x = THREE.MathUtils.damp(e.leftLeg.rotation.x, 0, 12, dt);
          e.rightLeg.rotation.x = THREE.MathUtils.damp(e.rightLeg.rotation.x, 0, 12, dt);
        }
      }

      e.fireAnimTimer = Math.max(0, e.fireAnimTimer - dt);
      if (rp.reloading) {
        e.reloadHoloRing.visible = true;
        e.reloadHoloRing.rotation.z = this.elapsed * 6.5;
        e.gunGroup.rotation.set(0.35, 0.45, -0.35);
      } else {
        const kick = e.fireAnimTimer > 0 ? Math.sin((e.fireAnimTimer / 0.14) * Math.PI) : 0;
        e.reloadHoloRing.visible = false;
        e.gunGroup.position.set(0.24, 1.07, -0.36 + kick * 0.09);
        e.gunGroup.rotation.set(kick * 0.18, 0, 0);
      }
    }
  }

  private updateBots(dt: number) {
    if (this.mpSession && !this.mpSession.isHost) {
      return;
    }

    const targets: TargetCandidate[] = [
      { id: 'player', pos: this.playerPos, vel: this.playerVel, alive: this.playerAlive },
      ...this.bots.map((b) => ({ id: b.id, pos: b.pos, vel: b.vel, alive: b.alive })),
      ...Array.from(this.remotePlayers.values()).map((rp) => ({
        id: rp.id,
        pos: rp.entity.pos,
        vel: rp.entity.vel,
        alive: rp.entity.alive,
      })),
    ];

    const zonePos =
      this.settings.mode === 'zone_control'
        ? this.arena.zoneLocations[this.zoneIndex].position
        : null;

    for (const bot of this.bots) {
      if (!bot.alive) {
        bot.respawnTimer -= dt;
        if (bot.respawnTimer <= 0) {
          const sp = this.pickBestSpawn(this.playerPos);
          bot.pos.copy(sp);
          bot.vel.set(0, 0, 0);
          bot.health = bot.maxHealth;
          bot.shield = DIFFICULTY_PROFILES[bot.difficulty ?? 'normal'].startShield;
          bot.alive = true;
          bot.ammoInMag = bot.magCapacity;
          bot.reloadTimer = 0;
          bot.fireAnimTimer = 0;
          bot.activePowerUps = {};
          bot.group.visible = true;
          bot.group.position.copy(sp);
        }
        continue;
      }

      updateBotAI(bot, dt, this.elapsed, this.arena, targets, zonePos, (shooter, targetPos, targetId) => {
        this.fireBotWeapon(shooter, targetPos, targetId);
      });
    }
  }

  private fireBotWeapon(bot: BotEntity, targetPos: THREE.Vector3, targetId: string) {
    const spec = WEAPONS[bot.weapon];
    const muzzleWorld = new THREE.Vector3();
    bot.muzzleObj.getWorldPosition(muzzleWorld);

    const aimTarget = new THREE.Vector3(targetPos.x, targetPos.y + 1.28, targetPos.z);
    const toAim = aimTarget.clone().sub(muzzleWorld);
    const dist = toAim.length();
    toAim.normalize();

    // Difficulty-scaled AI dispersion & lethality
    const diffProf = DIFFICULTY_PROFILES[bot.difficulty ?? 'normal'];
    const effectiveSkill = Math.min(0.98, bot.skill * diffProf.skillMult);
    const inaccuracy = (1 - effectiveSkill) * 0.115 + 0.015;
    toAim.x += (Math.random() - 0.5) * inaccuracy;
    toAim.y += (Math.random() - 0.5) * inaccuracy * 0.72;
    toAim.z += (Math.random() - 0.5) * inaccuracy;
    toAim.normalize();

    if (spec.fireMode === 'projectile') {
      const projMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const projMesh = new THREE.Mesh(this.projGeo, projMat);
      projMesh.position.copy(muzzleWorld);
      this.scene.add(projMesh);
      this.projectiles.push({
        ownerId: bot.id,
        ownerName: bot.name,
        ownerIsPlayer: false,
        weapon: bot.weapon,
        pos: muzzleWorld.clone(),
        vel: toAim.multiplyScalar((spec.projectileSpeed || 44) * Math.min(1.04, 0.8 + diffProf.speedMult * 0.2)),
        damage: spec.damage * 0.82 * diffProf.damageMult,
        splashRadius: spec.splashRadius || 4.4,
        age: 0,
        mesh: projMesh,
      });
      return;
    }

    // Raycast against arena & target
    const endPoint = muzzleWorld.clone().addScaledVector(toAim, Math.min(dist + 4, spec.range));
    const checkHit = hasLineOfSight(muzzleWorld, aimTarget, this.arena.raycastMeshes);
    this.spawnTracer(muzzleWorld, endPoint, spec.tracerColor, 1.15, 0.1);
    this.spawnTracer(muzzleWorld, endPoint, '#ffffff', 0.45, 0.075);
    this.spawnSparks(muzzleWorld, new THREE.Color(spec.tracerColor).getHex(), 3);

    if (!checkHit) return;

    // Bot hit probability & headshots scaled by Easy / Normal / Hard
    const baseHitChance =
      bot.weapon === 'scatter_shot'
        ? Math.max(0.18, 0.78 - dist * 0.022)
        : Math.max(0.22, effectiveSkill * 0.78 - dist * 0.007);
    const hitChance = Math.min(0.92, baseHitChance * diffProf.hitChanceMult);

    if (Math.random() < hitChance) {
      const isBotHeadshot = Math.random() < 0.16 * effectiveSkill * diffProf.headshotChanceMult;
      const dmg = Math.max(
        4,
        Math.round(
          spec.damage *
            (bot.weapon === 'scatter_shot' ? 2.25 : 0.82) *
            diffProf.damageMult *
            (bot.activePowerUps.precision ? 1.2 : 1.0) *
            (isBotHeadshot ? 1.35 : 1.0)
        )
      );
      if (targetId === 'player') {
        this.applyDamageToPlayer(dmg, bot.pos, bot.name, spec.shortName, bot.weapon);
      } else if (this.remotePlayers.has(targetId)) {
        this.mpSession?.send({
          type: 'player_hit',
          targetId,
          damage: dmg,
          headshot: isBotHeadshot,
          weaponName: `${bot.name} ${spec.shortName}`,
          weaponId: bot.weapon,
        });
      } else {
        const victim = this.bots.find((b) => b.id === targetId);
        if (victim && victim.alive) {
          this.applyDamageToBot(
            victim,
            dmg,
            bot.id,
            bot.name,
            false,
            spec.shortName,
            isBotHeadshot,
            aimTarget,
            bot.weapon
          );
        }
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age += dt;
      p.vel.y -= 4.5 * dt;

      const step = _vecA.copy(p.vel).multiplyScalar(dt);
      const stepDist = step.length();
      const stepDir = _dir.copy(step).normalize();

      let exploded = p.age > 3.5;
      let hitPos = p.pos.clone().add(step);

      if (!exploded && stepDist > 0.001) {
        _raycaster.set(p.pos, stepDir);
        _raycaster.near = 0;
        _raycaster.far = stepDist + 0.25;
        const arenaHits = _raycaster.intersectObjects(this.arena.raycastMeshes, false);
        if (arenaHits.length > 0) {
          exploded = true;
          hitPos = arenaHits[0].point.clone();
        }
      }

      // Proximity check against combatants
      if (!exploded) {
        if (!p.ownerIsPlayer && this.playerAlive) {
          const playerCenter = _vecB.set(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z);
          if (hitPos.distanceTo(playerCenter) < 0.95) {
            exploded = true;
          }
        }
        if (!exploded) {
          for (const b of this.bots) {
            if (!b.alive || b.id === p.ownerId) continue;
            const botCenter = _vecB.set(b.pos.x, b.pos.y + 0.95, b.pos.z);
            if (hitPos.distanceTo(botCenter) < 0.95) {
              exploded = true;
              break;
            }
          }
        }
      }

      if (exploded) {
        this.triggerExplosion(p, hitPos);
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      } else {
        p.pos.copy(hitPos);
        p.mesh.position.copy(hitPos);
        if (Math.random() < 0.7) {
          this.spawnSparks(hitPos, 0xf97316, 1);
        }
      }
    }
  }

  private triggerExplosion(proj: Projectile, center: THREE.Vector3) {
    const distToCam = center.distanceTo(this.camera.position);
    soundEngine.playExplosion(distToCam);
    if (distToCam < 22) {
      const proximity = Math.max(0, 1 - distToCam / 22);
      const isNovaBlast = proj.weapon === 'nova_launcher';
      this.addScreenShake(
        proximity * (isNovaBlast ? 0.72 : 0.56),
        (Math.random() - 0.5) * 0.032 * proximity,
        proximity * (isNovaBlast ? 2.6 : 1.8)
      );
    }

    // Visual explosion sphere + double shockwave rings + sparks
    const expMat = new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.78,
    });
    const expMesh = new THREE.Mesh(this.expGeo, expMat);
    expMesh.position.copy(center);
    expMesh.scale.setScalar(0.5);
    this.scene.add(expMesh);
    this.explosions.push({
      mesh: expMesh,
      mat: expMat,
      age: 0,
      maxAge: 0.34,
      maxScale: proj.splashRadius * 0.85,
    });
    this.spawnShockRing(center, _up, 0xfbbf24, 0.2, proj.splashRadius * 0.95, 0.32);
    this.spawnShockRing(center, _up, 0xf97316, 0.14, proj.splashRadius * 0.65, 0.25);
    const isNova = proj.weapon === 'nova_launcher';
    if (isNova) {
      this.spawnShockRing(center, _up, 0xfb923c, 0.3, proj.splashRadius * 1.15, 0.38);
      this.spawnSparks(center, 0xfb923c, 16);
    }
    this.spawnSparks(center, 0xf97316, 14);
    this.spawnSparks(center, 0xfef08a, 8);

    // Splash damage + strong launcher knockback / rocket-jump impulse on player
    const baseImpulse = WEAPONS[proj.weapon].selfImpulse || 22;
    const novaMult = isNova ? 1.45 : 1.0;
    const novaLift = isNova ? 1.5 : 1.0;
    if (this.playerAlive) {
      const playerCenter = new THREE.Vector3(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z);
      const d = playerCenter.distanceTo(center);
      if (d < proj.splashRadius) {
        const falloff = Math.max(0.24, 1 - d / proj.splashRadius);
        const push = playerCenter.clone().sub(center);
        if (push.lengthSq() < 0.0001) push.set(0, 1, 0);
        else push.normalize();

        if (proj.ownerIsPlayer) {
          // High-powered rocket-jump knockback
          const impulse = baseImpulse * falloff * novaMult;
          this.playerVel.addScaledVector(push, impulse);
          this.playerVel.y =
            Math.max(this.playerVel.y, 13.5 * falloff * novaLift) + 3.2 * falloff * novaLift;
          this.playerGrounded = false;
        } else {
          // Enemy launcher blast knockback + damage
          const hitImpulse = baseImpulse * 0.8 * falloff * novaMult;
          this.playerVel.addScaledVector(push, hitImpulse);
          this.playerVel.y = Math.max(this.playerVel.y, 8.5 * falloff * novaLift);
          this.playerGrounded = false;
          this.applyDamageToPlayer(
            Math.round(proj.damage * falloff),
            center,
            proj.ownerName,
            WEAPONS[proj.weapon].shortName,
            proj.weapon
          );
        }
      }
    }

    // Splash damage + explosive blast knockback on bots
    let anyKill = false;
    let anyShield = false;
    let anyHit = false;
    for (const b of this.bots) {
      if (!b.alive) continue;
      if (!proj.ownerIsPlayer && b.id === proj.ownerId) continue;
      const botCenter = new THREE.Vector3(b.pos.x, b.pos.y + 0.95, b.pos.z);
      const d = botCenter.distanceTo(center);
      if (d < proj.splashRadius) {
        const falloff = Math.max(0.28, 1 - d / proj.splashRadius);
        const botPush = botCenter.clone().sub(center);
        if (botPush.lengthSq() < 0.0001) botPush.set(0, 1, 0);
        else botPush.normalize();
        const botImpulse = baseImpulse * 1.25 * falloff * novaMult;
        b.vel.addScaledVector(botPush, botImpulse);
        b.vel.y = Math.max(b.vel.y, 12.5 * falloff * novaLift) + 4.0 * falloff * novaLift;
        b.grounded = false;

        const dmg = Math.round(proj.damage * falloff);
        const res = this.applyDamageToBot(
          b,
          dmg,
          proj.ownerId,
          proj.ownerName,
          proj.ownerIsPlayer,
          WEAPONS[proj.weapon].shortName,
          false,
          botCenter,
          proj.weapon
        );
        anyHit = true;
        if (res.shielded) anyShield = true;
        if (res.killed) anyKill = true;
      }
    }

    if (proj.ownerIsPlayer && this.mpSession) {
      for (const rp of this.remotePlayers.values()) {
        if (!rp.entity.alive) continue;
        const rpCenter = new THREE.Vector3(rp.entity.pos.x, rp.entity.pos.y + 0.95, rp.entity.pos.z);
        const d = rpCenter.distanceTo(center);
        if (d < proj.splashRadius) {
          const falloff = Math.max(0.28, 1 - d / proj.splashRadius);
          const dmg = Math.round(proj.damage * falloff);
          this.mpSession.send({
            type: 'player_hit',
            targetId: rp.id,
            damage: dmg,
            headshot: false,
            weaponName: WEAPONS[proj.weapon].shortName,
            weaponId: proj.weapon,
          });
          anyHit = true;
        }
      }
    }

    if (proj.ownerIsPlayer && anyHit) {
      this.shotsHit++;
      this.hitmarkerType = anyKill ? 'kill' : anyShield ? 'shield' : 'body';
      this.hitmarkerAge = 0;
      this.hitmarkerSeq++;
      soundEngine.playHitmarker(false);
      this.emitHudSnapshot();
    }
  }

  private applyDamageToBot(
    bot: BotEntity,
    amount: number,
    attackerId: string,
    attackerName: string,
    attackerIsPlayer: boolean,
    weaponName: string,
    headshot: boolean,
    hitPos: THREE.Vector3,
    weaponId?: WeaponId
  ): { killed: boolean; shielded: boolean } {
    if (!bot.alive) return { killed: false, shielded: false };

    const mitigation = bot.activePowerUps.aegis ? 0.8 : 1.0;
    let remaining = Math.max(1, Math.round(amount * mitigation));
    let shieldedHit = false;

    if (bot.shield > 0) {
      shieldedHit = true;
      const absorbed = Math.min(bot.shield, remaining);
      bot.shield -= absorbed;
      remaining -= absorbed;
    }

    bot.health = Math.max(0, bot.health - remaining);
    bot.hitFlashTimer = 0.1;

    if (attackerIsPlayer) {
      this.playerDamageDealt += amount;
      this.onChallengeEvent?.({ damage: amount });
      this.worldDamageNumbers.push({
        id: this.nextId++,
        worldPos: hitPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.35, 0)),
        amount,
        headshot,
        shielded: shieldedHit,
        age: 0,
      });
    } else {
      const attackerBot = this.bots.find((b) => b.id === attackerId);
      if (attackerBot) attackerBot.damageDealt += amount;
    }

    if (bot.health <= 0) {
      bot.alive = false;
      bot.deaths++;
      bot.respawnTimer = 2.6;
      bot.group.visible = false;
      this.spawnSparks(bot.pos.clone().add(new THREE.Vector3(0, 1, 0)), bot.colorNum, 18);

      if (attackerIsPlayer) {
        this.playerKills++;
        this.streakCount++;
        this.bestStreak = Math.max(this.bestStreak, this.streakCount);
        if (this.powerUpCooldown > 0) {
          this.powerUpCooldown = Math.max(0, this.powerUpCooldown - 3.0);
        }
        const pts = 100 + (headshot ? 25 : 0) + (this.playerInsideZone ? 50 : 0);
        this.playerScore += pts;
        this.elimBanner = { victim: bot.name, points: pts, headshot };
        this.elimBannerTimer = 2.2;

        const effectiveWeapon = weaponId ?? this.currentWeapon;
        const wClass = WEAPONS[effectiveWeapon].weaponClass;
        const deltas: Partial<Record<ChallengeMetric, number>> = { kills: 1 };
        if (headshot) deltas.headshots = 1;
        if (wClass === 'Sniper' || effectiveWeapon === 'prism_sniper') deltas.sniperKills = 1;
        if (wClass === 'Shotgun' || effectiveWeapon === 'hellfire_shotgun') deltas.shotgunKills = 1;
        if (wClass === 'SMG' || wClass === 'Rifle' || effectiveWeapon === 'abyssal_rifle') {
          deltas.autoKills = 1;
        }
        if (this.slideTimer > 0 || !this.playerGrounded || this.isWallRunning) {
          deltas.movementKills = 1;
        }
        this.onChallengeEvent?.(deltas, { bestStreak: this.streakCount });

        if (this.streakCount >= 2) {
          const labels = ['', '', 'DOUBLE KILL', 'TRIPLE KILL', 'QUADRA KILL', 'UNSTOPPABLE'];
          this.streakBanner = labels[Math.min(this.streakCount, 5)] || `${this.streakCount}X STREAK`;
          this.streakBannerTimer = 2.4;
        }
        soundEngine.playKillConfirm(this.streakCount);
      } else {
        const attackerBot = this.bots.find((b) => b.id === attackerId);
        if (attackerBot) {
          attackerBot.kills++;
          attackerBot.score += 100;
        }
      }

      this.pushKillFeed(
        attackerName,
        attackerIsPlayer,
        bot.name,
        false,
        weaponName,
        headshot,
        weaponId
      );
      return { killed: true, shielded: shieldedHit };
    }

    return { killed: false, shielded: shieldedHit };
  }

  private applyDamageToPlayer(
    amount: number,
    attackerPos: THREE.Vector3,
    attackerName: string,
    weaponName: string,
    weaponId?: WeaponId,
    fromRemotePeer = false
  ) {
    if (!this.playerAlive) return;

    const mitigation = this.activePowerUps.aegis ? 0.8 : 1.0;
    let remaining = Math.max(1, Math.round(amount * mitigation));

    if (this.playerShield > 0) {
      const absorbed = Math.min(this.playerShield, remaining);
      this.playerShield -= absorbed;
      remaining -= absorbed;
    }

    this.playerHealth = Math.max(0, this.playerHealth - remaining);
    this.damageFlash = 1.0;
    this.addScreenShake(
      Math.min(0.42, 0.16 + remaining * 0.005),
      (Math.random() - 0.5) * 0.022,
      0.7
    );

    // Calculate relative damage direction angle for HUD arc
    const dx = attackerPos.x - this.playerPos.x;
    const dz = attackerPos.z - this.playerPos.z;
    const worldAngle = Math.atan2(dx, dz);
    this.damageAngle = worldAngle - this.playerYaw;

    soundEngine.playDamageTaken();

    if (this.playerHealth <= 0) {
      this.playerAlive = false;
      this.playerDeaths++;
      this.streakCount = 0;
      this.playerRespawnTimer = 2.0; // Fast 2.0s respawn!
      this.killerName = attackerName;
      this.killerWeapon = weaponName;
      this.reloading = false;
      this.mouseDownLeft = false;
      this.mouseDownRight = false;

      if (!fromRemotePeer) {
        const attackerBot = this.bots.find((b) => b.name === attackerName);
        if (attackerBot) {
          attackerBot.kills++;
          attackerBot.score += 100;
        }
        this.pushKillFeed(attackerName, false, this.getPlayerName(), true, weaponName, false, weaponId);
      }
    }
  }

  private pushKillFeed(
    killerName: string,
    killerIsPlayer: boolean,
    victimName: string,
    victimIsPlayer: boolean,
    weaponName: string,
    headshot: boolean,
    weaponId?: WeaponId
  ) {
    this.killFeed.unshift({
      id: this.nextId++,
      killerName,
      killerIsPlayer,
      victimName,
      victimIsPlayer,
      weaponName,
      weaponId,
      headshot,
      timestamp: this.elapsed,
    });
    if (this.killFeed.length > 4) {
      this.killFeed.length = 4;
    }
  }

  private applyPlayerAimAssist(dt: number, isAds: boolean) {
    this.aimAssistFriction = 1.0;
    this.aimbotLockedName = null;
    if (!this.playerAlive) return;

    const isCrazyAimbot =
      this.settings.adminUnlocked &&
      this.settings.adminAimbot &&
      this.isAdminWeapon();

    if (!isCrazyAimbot && !this.settings.aimAssist) return;

    const camOrigin = _vecA.set(
      this.playerPos.x,
      this.playerPos.y + this.eyeHeight,
      this.playerPos.z
    );
    _euler.set(this.playerPitch, this.playerYaw, 0, 'YXZ');
    _quat.setFromEuler(_euler);
    const camForward = _dir.set(0, 0, -1).applyQuaternion(_quat).normalize();

    const maxCone = isCrazyAimbot ? Math.PI : isAds ? 0.24 : 0.18;
    const isLongRange =
      this.isAdminWeapon() ||
      WEAPONS[this.currentWeapon].weaponClass === 'Sniper' ||
      WEAPONS[this.currentWeapon].weaponClass === 'Rifle';
    const maxRange = isCrazyAimbot ? 240 : isLongRange ? 210 : 145;
    let bestBot: BotEntity | null = null;
    let bestAngle = maxCone;
    const bestTarget = _vecC;

    for (const b of this.bots) {
      if (!b.alive) continue;
      if (isCrazyAimbot) {
        b.headHitbox.getWorldPosition(_vecB);
      } else {
        _vecB.set(b.pos.x, b.pos.y + 1.32, b.pos.z);
      }
      const toBotX = _vecB.x - camOrigin.x;
      const toBotY = _vecB.y - camOrigin.y;
      const toBotZ = _vecB.z - camOrigin.z;
      const dist = Math.hypot(toBotX, toBotY, toBotZ);
      if (dist < 1.0 || dist > maxRange) continue;

      const dot =
        (toBotX * camForward.x + toBotY * camForward.y + toBotZ * camForward.z) / dist;
      const angle = Math.acos(Math.min(1, Math.max(-1, dot)));
      if (angle < bestAngle && hasLineOfSight(camOrigin, _vecB, this.arena.raycastMeshes)) {
        bestAngle = angle;
        bestBot = b;
        bestTarget.copy(_vecB);
      }
    }

    if (!bestBot) return;

    if (isCrazyAimbot) {
      this.aimbotLockedName = bestBot.name;
      // Crazy snap-lock onto enemy head whenever scoped, firing, or actively aiming
      if (isAds || this.mouseDownLeft || this.mouseAimActiveTimer > 0) {
        const dx = bestTarget.x - camOrigin.x;
        const dy = bestTarget.y - camOrigin.y;
        const dz = bestTarget.z - camOrigin.z;
        const horizDist = Math.max(0.001, Math.hypot(dx, dz));
        const targetYaw = Math.atan2(-dx, -dz);
        const targetPitch = Math.atan2(dy, horizDist);

        let dYaw = targetYaw - this.playerYaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        const dPitch = targetPitch - this.playerPitch;

        const snapSpeed = isAds || this.mouseDownLeft ? 58 : 26;
        const t = 1 - Math.exp(-snapSpeed * dt);
        this.playerYaw += dYaw * t;
        this.playerPitch = Math.max(
          -Math.PI * 0.485,
          Math.min(Math.PI * 0.485, this.playerPitch + dPitch * t)
        );
      }
      return;
    }

    // Sticky reticle slowdown / friction bubble when crosshair approaches an enemy
    if (bestAngle < 0.095) {
      this.aimAssistFriction = isAds ? 0.52 : 0.62;
    }

    // Strong rotational tracking while aiming, scoping, firing, or sweeping close to target
    if (
      this.mouseAimActiveTimer > 0 ||
      isAds ||
      this.mouseDownLeft ||
      bestAngle < 0.12
    ) {
      const dx = bestTarget.x - camOrigin.x;
      const dy = bestTarget.y - camOrigin.y;
      const dz = bestTarget.z - camOrigin.z;
      const horizDist = Math.max(0.001, Math.hypot(dx, dz));
      const targetYaw = Math.atan2(-dx, -dz);
      const targetPitch = Math.atan2(dy, horizDist);

      let dYaw = targetYaw - this.playerYaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      const dPitch = targetPitch - this.playerPitch;

      const pullStrength = isAds
        ? this.mouseDownLeft
          ? 16.5
          : 13.5
        : this.mouseDownLeft
          ? 11.0
          : 8.2;
      const t = 1 - Math.exp(-pullStrength * dt);
      this.playerYaw += dYaw * t;
      this.playerPitch = Math.max(
        -Math.PI * 0.485,
        Math.min(Math.PI * 0.485, this.playerPitch + dPitch * t)
      );
    }
  }

  private spawnTracer(
    start: THREE.Vector3,
    end: THREE.Vector3,
    colorHex: string,
    thicknessScale = 1.0,
    maxAge = 0.09
  ) {
    const dist = start.distanceTo(end);
    if (dist < 0.2) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(this.tracerGeo, mat);
    mesh.position.copy(start).lerp(end, 0.5);
    mesh.scale.set(thicknessScale, thicknessScale, dist);
    mesh.lookAt(end);
    this.scene.add(mesh);
    this.tracers.push({ mesh, mat, age: 0, maxAge });
  }

  private spawnShockRing(
    pos: THREE.Vector3,
    normal: THREE.Vector3,
    color: number,
    startScale: number,
    maxScale: number,
    maxAge = 0.22
  ) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.shockRingGeo, mat);
    mesh.position.copy(pos);
    const lookTarget = pos.clone().add(normal.lengthSq() > 0.001 ? normal : _up);
    mesh.lookAt(lookTarget);
    mesh.scale.setScalar(startScale);
    this.scene.add(mesh);
    this.shockRings.push({
      mesh,
      mat,
      age: 0,
      maxAge,
      startScale,
      maxScale,
    });
  }

  private spawnSparks(pos: THREE.Vector3, color: number, count: number) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.sparks.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 9,
          Math.random() * 6 + 1,
          (Math.random() - 0.5) * 9
        ),
        age: 0,
        maxAge: 0.24 + Math.random() * 0.14,
      });
    }
  }

  private updateVisualEffects(dt: number) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.age += dt;
      if (t.age >= t.maxAge) {
        this.scene.remove(t.mesh);
        t.mat.dispose();
        this.tracers.splice(i, 1);
      } else {
        t.mat.opacity = 0.85 * (1 - t.age / t.maxAge);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dt;
      if (s.age >= s.maxAge) {
        this.scene.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.sparks.splice(i, 1);
      } else {
        s.vel.y -= 18 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        (s.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - s.age / s.maxAge;
      }
    }

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.age += dt;
      if (ex.age >= ex.maxAge) {
        this.scene.remove(ex.mesh);
        ex.mat.dispose();
        this.explosions.splice(i, 1);
      } else {
        const p = ex.age / ex.maxAge;
        ex.mesh.scale.setScalar(0.5 + p * ex.maxScale);
        ex.mat.opacity = 0.78 * (1 - p);
      }
    }

    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const sr = this.shockRings[i];
      sr.age += dt;
      if (sr.age >= sr.maxAge) {
        this.scene.remove(sr.mesh);
        sr.mat.dispose();
        this.shockRings.splice(i, 1);
      } else {
        const p = sr.age / sr.maxAge;
        const ease = 1 - Math.pow(1 - p, 2.2);
        sr.mesh.scale.setScalar(sr.startScale + (sr.maxScale - sr.startScale) * ease);
        sr.mat.opacity = 0.92 * (1 - p);
      }
    }

    for (let i = this.worldDamageNumbers.length - 1; i >= 0; i--) {
      const d = this.worldDamageNumbers[i];
      d.age += dt;
      d.worldPos.y += dt * 1.1;
      if (d.age > 0.75) {
        this.worldDamageNumbers.splice(i, 1);
      }
    }

    // Expire old kill feed items after 5.5s
    this.killFeed = this.killFeed.filter((k) => this.elapsed - k.timestamp < 5.5);
  }

  private buildLeaderboard(): CombatantStats[] {
    const list: CombatantStats[] = [
      {
        id: 'player',
        name: this.getPlayerName(),
        isPlayer: true,
        color: '#06b6d4',
        kills: this.playerKills,
        deaths: this.playerDeaths,
        score: this.playerScore,
        damageDealt: this.playerDamageDealt,
        alive: this.playerAlive,
      },
      ...Array.from(this.remotePlayers.values()).map((rp) => ({
        id: rp.id,
        name: rp.name,
        isPlayer: false,
        color: rp.color,
        kills: rp.entity.kills,
        deaths: rp.entity.deaths,
        score: rp.entity.score,
        damageDealt: rp.entity.damageDealt,
        alive: rp.entity.alive,
      })),
      ...this.bots.map((b) => ({
        id: b.id,
        name: b.name,
        isPlayer: false,
        color: b.colorHex,
        kills: b.kills,
        deaths: b.deaths,
        score: b.score,
        damageDealt: b.damageDealt,
        alive: b.alive,
      })),
    ];
    list.sort((a, b) => b.score - a.score || b.kills - a.kills || a.deaths - b.deaths);
    return list;
  }

  private emitHudSnapshot() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    // Project floating damage numbers
    const damageMarkers: DamageMarker[] = [];
    for (const d of this.worldDamageNumbers) {
      _vecA.copy(d.worldPos).project(this.camera);
      if (_vecA.z < 1) {
        damageMarkers.push({
          id: d.id,
          x: ((_vecA.x + 1) / 2) * w,
          y: ((-_vecA.y + 1) / 2) * h,
          amount: d.amount,
          headshot: d.headshot,
          shielded: d.shielded,
          age: d.age,
        });
      }
    }

    // Project visible enemy & remote player nameplates & health bars
    const enemyIndicators: EnemyIndicator[] = [];
    if (this.phase === 'playing' && this.playerAlive) {
      const camForward = _dir.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
      const visibleEntities: BotEntity[] = [...this.bots];
      for (const rp of this.remotePlayers.values()) {
        visibleEntities.push(rp.entity);
      }

      for (const b of visibleEntities) {
        if (!b.alive) continue;
        const headWorld = _vecB.set(b.pos.x, b.pos.y + 2.15, b.pos.z);
        const toBot = _vecC.copy(headWorld).sub(this.camera.position);
        const dist = toBot.length();
        if (dist > 45) continue;
        toBot.divideScalar(dist);
        if (camForward.dot(toBot) < 0.45) continue;

        if (!hasLineOfSight(this.camera.position, headWorld, this.arena.raycastMeshes)) continue;

        _vecA.copy(headWorld).project(this.camera);
        if (_vecA.z < 1) {
          enemyIndicators.push({
            id: b.id,
            name: b.name,
            x: ((_vecA.x + 1) / 2) * w,
            y: ((-_vecA.y + 1) / 2) * h,
            health: b.health,
            maxHealth: b.maxHealth,
            shield: b.shield,
            distance: Math.round(dist),
            color: b.colorHex,
          });
        }
      }
    }

    const activePowerUps = POWERUP_ORDER
      .filter((t) => (this.activePowerUps[t] ?? 0) > 0)
      .map((t) => ({
        type: t,
        name: POWERUPS[t].name,
        remaining: this.activePowerUps[t]!,
        duration: POWERUPS[t].duration,
        color: POWERUPS[t].color,
      }));

    const selectedPuType = this.settings.selectedPowerUp ?? 'overdrive';
    const selectedPuSpec = POWERUPS[selectedPuType];
    const equippedPowerUp = {
      type: selectedPuType,
      name: selectedPuSpec.name,
      description: selectedPuSpec.description,
      color: selectedPuSpec.color,
      activeRemaining: this.activePowerUps[selectedPuType] ?? 0,
      activeDuration: selectedPuSpec.duration,
      cooldownRemaining: this.powerUpCooldown,
      cooldownDuration: selectedPuSpec.cooldown,
    };

    const spec = WEAPONS[this.currentWeapon];
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    const isAds = this.mouseDownRight && !this.reloading;
    const crosshairSpread =
      (isAds ? 4 : 10) +
      (this.currentWeapon === 'scatter_shot' ? 14 : 0) +
      horizSpeed * 0.55 +
      this.crosshairRecoilSpread;

    const zone = this.arena.zoneLocations[this.zoneIndex];

    this.onHudUpdate({
      phase: this.phase,
      pointerLocked: this.pointerLocked,
      timeRemaining: this.timeRemaining,
      totalDuration: this.settings.durationSeconds,
      mode: this.settings.mode,
      mapId: this.arena.mapId,
      mapName: MAPS[this.arena.mapId].name,
      health: this.playerHealth,
      maxHealth: this.playerMaxHealth,
      shield: this.playerShield,
      maxShield: this.playerMaxShield,
      alive: this.playerAlive,
      respawnTimer: Math.max(0, this.playerRespawnTimer),
      killerName: this.killerName,
      killerWeapon: this.killerWeapon,
      currentWeapon: this.currentWeapon,
      availableWeapons: [...this.availableWeapons],
      ammo: { ...this.ammo },
      reloading: this.reloading,
      reloadProgress: this.reloading ? Math.min(1, this.reloadTimer / spec.reloadTime) : 0,
      isSprinting: (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && horizSpeed > 10.5 && !this.isWallRunning,
      isSliding: this.slideTimer > 0,
      isWallRunning: this.isWallRunning,
      wallRunSide: this.wallRunSide,
      airJumpsLeft: this.airJumpsLeft,
      maxAirJumps: this.maxAirJumps,
      isGrounded: this.playerGrounded,
      isAds,
      speed: horizSpeed,
      crosshairSpread,
      hitmarkerType: this.hitmarkerAge < 0.26 ? this.hitmarkerType : 'none',
      hitmarkerAge: this.hitmarkerAge,
      hitmarkerSeq: this.hitmarkerSeq,
      damageFlash: this.damageFlash,
      damageAngle: this.damageAngle,
      activePowerUps,
      equippedPowerUp,
      zoneStatus: {
        active: this.settings.mode === 'zone_control',
        label: zone.label,
        holderName: this.zoneHolderName,
        holderIsPlayer: this.zoneHolderId === 'player',
        contested: this.zoneContested,
        playerInside: this.playerInsideZone,
        rotateTimer: this.zoneRotateTimer,
      },
      streakCount: this.streakCount,
      streakBanner: this.streakBanner,
      elimBanner: this.elimBanner,
      objectiveBanner: this.objectiveBanner,
      leaderboard: this.buildLeaderboard(),
      killFeed: [...this.killFeed],
      damageMarkers,
      enemyIndicators,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      bestStreak: this.bestStreak,
      adminAimbotActive:
        this.settings.adminUnlocked &&
        this.settings.adminAimbot &&
        this.isAdminWeapon(),
      aimbotTarget: this.aimbotLockedName,
      challengeBanner: this.challengeBanner,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('contextmenu', this.handleContextMenu);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.clearRemotePlayers();
    if (this.mpSession) {
      this.mpSession.close();
      this.mpSession = null;
    }
    this.clearDynamicEntities();
    this.arena.dispose();
    this.weaponRig.dispose();
    this.characterRig.dispose();
    this.pmremEnv.dispose();
    this.sparkGeo.dispose();
    this.projGeo.dispose();
    this.expGeo.dispose();
    this.tracerGeo.dispose();
    this.shockRingGeo.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
