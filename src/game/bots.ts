import * as THREE from 'three';
import { ArenaData, resolveEntityPhysics } from './arena';
import { BotDifficulty, DIFFICULTY_PROFILES, POWERUP_ORDER, PowerUpType, WEAPONS, WeaponId } from './types';

export interface BotConfig {
  id: string;
  name: string;
  colorHex: string;
  colorNum: number;
  weapon: WeaponId;
  skill: number; // 0.65 - 0.95
}

export const BOT_ROSTER: BotConfig[] = [
  { id: 'bot_vortex', name: 'VORTEX', colorHex: '#f97316', colorNum: 0xf97316, weapon: 'pulse_smg', skill: 0.84 },
  { id: 'bot_kestrel', name: 'KESTREL', colorHex: '#ec4899', colorNum: 0xec4899, weapon: 'rail_carbine', skill: 0.9 },
  { id: 'bot_cipher', name: 'CIPHER', colorHex: '#eab308', colorNum: 0xeab308, weapon: 'scatter_shot', skill: 0.8 },
  { id: 'bot_valkyrie', name: 'VALKYRIE', colorHex: '#a855f7', colorNum: 0xa855f7, weapon: 'nova_launcher', skill: 0.85 },
  { id: 'bot_onyx', name: 'ONYX', colorHex: '#ef4444', colorNum: 0xef4444, weapon: 'pulse_smg', skill: 0.86 },
  { id: 'bot_solaris', name: 'SOLARIS', colorHex: '#14b8a6', colorNum: 0x14b8a6, weapon: 'rail_carbine', skill: 0.82 },
  { id: 'bot_spectre', name: 'SPECTRE', colorHex: '#6366f1', colorNum: 0x6366f1, weapon: 'scatter_shot', skill: 0.94 },
];

export interface BotEntity {
  id: string;
  name: string;
  colorHex: string;
  colorNum: number;
  weapon: WeaponId;
  skill: number;
  difficulty: BotDifficulty;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  grounded: boolean;
  health: number;
  maxHealth: number;
  shield: number;
  maxShield: number;
  alive: boolean;
  respawnTimer: number;
  kills: number;
  deaths: number;
  score: number;
  damageDealt: number;
  fireCooldown: number;
  ammoInMag: number;
  magCapacity: number;
  reloadTimer: number;
  reloadDuration: number;
  fireAnimTimer: number;
  strafeDir: number;
  strafeTimer: number;
  jumpCooldown: number;
  airJumpsLeft: number;
  slideTimer: number;
  slideCooldown: number;
  currentWaypointId: number;
  prevWaypointId: number;
  stuckTimer: number;
  lastCheckPos: THREE.Vector3;
  activePowerUps: Partial<Record<PowerUpType, number>>;
  hitFlashTimer: number;

  // 3D Hierarchy
  group: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArmGroup: THREE.Group;
  rightArmGroup: THREE.Group;
  leftHandFx: THREE.Mesh;
  rightHandFx: THREE.Mesh;
  gunGroup: THREE.Group;
  gunMag: THREE.Mesh;
  reloadHoloRing: THREE.Mesh;
  reloadInnerRing: THREE.Mesh;
  reloadBeam: THREE.Mesh;
  reloadOrbA: THREE.Mesh;
  reloadOrbB: THREE.Mesh;
  headMesh: THREE.Mesh;
  torsoMesh: THREE.Mesh;
  shieldAura: THREE.Mesh;
  bodyHitbox: THREE.Mesh;
  headHitbox: THREE.Mesh;
  muzzleObj: THREE.Object3D;
}

const _toTarget = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _rightDir = new THREE.Vector3();
const _losOrigin = new THREE.Vector3();
const _losTarget = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();

export function createBotEntity(
  cfg: BotConfig,
  spawnPos: THREE.Vector3,
  scene: THREE.Scene,
  customColors?: {
    armor?: number;
    accent?: number;
    visor?: number;
    hitboxKey?: 'botId' | 'remotePeerId';
    difficulty?: BotDifficulty;
  }
): BotEntity {
  const group = new THREE.Group();
  group.position.copy(spawnPos);

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const armorHex = customColors?.armor ?? 0x162032;
  const accentHex = customColors?.accent ?? cfg.colorNum;
  const visorHex = customColors?.visor ?? cfg.colorNum;

  const matArmor = new THREE.MeshPhysicalMaterial({
    color: armorHex,
    roughness: 0.34,
    metalness: 0.72,
    clearcoat: 0.4,
    clearcoatRoughness: 0.25,
  });
  const matAccent = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.28,
    metalness: 0.58,
  });
  const matVisor = new THREE.MeshStandardMaterial({
    color: visorHex,
    emissive: visorHex,
    emissiveIntensity: 1.75,
    roughness: 0.12,
    metalness: 0.85,
  });
  const matDark = new THREE.MeshStandardMaterial({
    color: 0x0b1120,
    roughness: 0.72,
    metalness: 0.24,
  });
  const matSteel = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.22,
    metalness: 0.9,
  });
  const matHandEnergy = new THREE.MeshBasicMaterial({
    color: cfg.colorNum,
    transparent: true,
    opacity: 0.75,
  });
  const matReloadHolo = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const matReloadAccent = new THREE.MeshBasicMaterial({
    color: cfg.colorNum,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });

  // Articulated Armored Legs (pivoted at hip y = 0.78)
  const buildBotLeg = (sideX: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(sideX, 0.78, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.38, 10), matDark);
    thigh.position.set(0, -0.18, 0);
    thigh.castShadow = true;

    const thighPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.16), matArmor);
    thighPlate.position.set(sideX > 0 ? 0.04 : -0.04, -0.18, -0.02);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.1), matAccent);
    kneePad.position.set(0, -0.37, -0.09);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.078, 0.36, 10), matArmor);
    shin.position.set(0, -0.54, 0.01);
    shin.castShadow = true;

    const shinStrip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.04), matVisor);
    shinStrip.position.set(sideX > 0 ? 0.08 : -0.08, -0.53, 0);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.27), matDark);
    boot.position.set(0, -0.73, -0.04);
    boot.castShadow = true;

    const bootToe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.1), matSteel);
    bootToe.position.set(0, -0.74, -0.14);

    legPivot.add(thigh, thighPlate, kneePad, shin, shinStrip, boot, bootToe);
    bodyGroup.add(legPivot);
    return legPivot;
  };

  const leftLeg = buildBotLeg(-0.165);
  const rightLeg = buildBotLeg(0.165);

  // Pelvis & Tactical Belt
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.16, 12), matDark);
  pelvis.position.set(0, 0.84, 0);
  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.26), matSteel);
  beltBuckle.position.set(0, 0.86, -0.08);
  bodyGroup.add(pelvis, beltBuckle);

  // Tapered Armored Torso + Dorsal Spine Pack + Reactor Core
  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.21, 0.56, 12), matArmor);
  torsoMesh.position.set(0, 1.15, 0);
  torsoMesh.scale.set(1.12, 1, 0.72);
  torsoMesh.castShadow = true;
  bodyGroup.add(torsoMesh);

  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.34), matArmor);
  chestPlate.position.set(0, 1.2, -0.02);
  chestPlate.castShadow = true;
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), matVisor);
  chestCore.position.set(0, 1.21, -0.19);
  const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.36), matAccent);
  chestTrim.position.set(0, 1.32, -0.02);
  const backPack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.14), matDark);
  backPack.position.set(0, 1.2, 0.19);
  const backThruster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.04), matVisor);
  backThruster.position.set(0, 1.21, 0.26);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.042, 8, 16), matDark);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.43, 0);
  bodyGroup.add(chestPlate, chestCore, chestTrim, backPack, backThruster, collar);

  // Angled Swept Shoulder Pauldrons
  const buildPauldron = (side: number) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(side * 0.36, 1.35, 0);
    pGroup.rotation.z = side * -0.26;
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.28), matArmor);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.24), matAccent);
    blade.position.y = 0.08;
    pGroup.add(shell, blade);
    bodyGroup.add(pGroup);
  };
  buildPauldron(-1);
  buildPauldron(1);

  // Sculpted Tactical Helmet, Split Glowing Visor & Side Comms Antennae
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.33, 0.34), matArmor);
  headMesh.position.set(0, 1.62, 0);
  headMesh.castShadow = true;
  bodyGroup.add(headMesh);

  const helmCrest = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.36), matAccent);
  helmCrest.position.set(0, 1.79, 0.01);
  const chinGuard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.11, 0.22), matDark);
  chinGuard.position.set(0, 1.5, -0.08);
  const visorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.095, 0.07), matVisor);
  visorMesh.position.set(0, 1.63, -0.16);
  const antennaL = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.18, 6), matSteel);
  antennaL.position.set(-0.18, 1.72, 0.04);
  const earPodR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), matAccent);
  earPodR.rotation.z = Math.PI / 2;
  earPodR.position.set(0.17, 1.61, 0);
  bodyGroup.add(helmCrest, chinGuard, visorMesh, antennaL, earPodR);

  // Articulated Right & Left Arms + Armored Gauntlets + Glowing Hand Effect Cuffs
  const buildBotArm = (sideX: number): { armGroup: THREE.Group; handFx: THREE.Mesh } => {
    const armGroup = new THREE.Group();
    armGroup.position.set(sideX, 1.32, 0);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.28, 10), matDark);
    upper.position.set(0, -0.12, -0.06);
    upper.rotation.x = 0.45;

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.28, 10), matArmor);
    forearm.position.set(0, -0.22, -0.24);
    forearm.rotation.x = 1.18;

    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.085, 0.14), matAccent);
    gauntlet.position.set(0, -0.26, -0.35);

    const handFx = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.01, 8, 18), matHandEnergy);
    handFx.position.set(0, -0.26, -0.37);

    armGroup.add(upper, forearm, gauntlet, handFx);
    bodyGroup.add(armGroup);
    return { armGroup, handFx };
  };

  const leftArmBuilt = buildBotArm(-0.34);
  const rightArmBuilt = buildBotArm(0.34);

  // Detailed Multi-Part Held Weapon (facing -Z) with Detachable Glowing Mag & Reload Holo Ring
  const gunGroup = new THREE.Group();
  gunGroup.position.set(0.24, 1.07, -0.36);

  const gunReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.115, 0.52), matDark);
  const gunShroud = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.34), matArmor);
  gunShroud.position.set(0, 0.06, -0.06);
  const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.38, 10), matSteel);
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0, 0.025, -0.34);
  const gunCore = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.022, 0.36), matVisor);
  gunCore.position.set(0, 0.042, -0.14);
  const gunOptic = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.042, 0.1), matArmor);
  gunOptic.position.set(0, 0.105, 0.02);

  const gunMag = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.15, 0.075), matAccent);
  gunMag.position.set(0, -0.1, -0.08);
  gunMag.rotation.x = 0.18;

  const reloadHoloRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.012, 8, 28), matReloadHolo);
  reloadHoloRing.position.set(0, 0.02, -0.1);
  reloadHoloRing.visible = false;

  const reloadInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.008, 6, 22), matReloadAccent);
  reloadInnerRing.position.set(0, 0.02, -0.1);
  reloadInnerRing.visible = false;

  const reloadBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.036, 0.28, 10), matReloadHolo);
  reloadBeam.position.set(0, -0.14, -0.09);
  reloadBeam.visible = false;

  const reloadOrbA = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), matReloadAccent);
  const reloadOrbB = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), matReloadHolo);
  reloadOrbA.visible = false;
  reloadOrbB.visible = false;

  gunGroup.add(
    gunReceiver,
    gunShroud,
    gunBarrel,
    gunCore,
    gunOptic,
    gunMag,
    reloadHoloRing,
    reloadInnerRing,
    reloadBeam,
    reloadOrbA,
    reloadOrbB
  );
  bodyGroup.add(gunGroup);

  const muzzleObj = new THREE.Object3D();
  muzzleObj.position.set(0.24, 1.095, -0.92);
  bodyGroup.add(muzzleObj);

  // Energy Shield Aura (visible when Aegis active)
  const shieldAura = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 16, 12),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.22,
      wireframe: true,
    })
  );
  shieldAura.position.y = 1.0;
  shieldAura.visible = false;
  group.add(shieldAura);

  // Simplified Invisible Hitboxes for crisp FPS raycasting
  const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
  const hbKey = customColors?.hitboxKey ?? 'botId';
  const bodyHitbox = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.32, 10), hitboxMat);
  bodyHitbox.position.set(0, 0.72, 0);
  bodyHitbox.userData = { [hbKey]: cfg.id, isHead: false };
  group.add(bodyHitbox);

  const headHitbox = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), hitboxMat);
  headHitbox.position.set(0, 1.62, 0);
  headHitbox.userData = { [hbKey]: cfg.id, isHead: true };
  group.add(headHitbox);

  scene.add(group);

  const magCapacity = Math.max(4, Math.min(22, WEAPONS[cfg.weapon].magSize));
  const difficulty: BotDifficulty = customColors?.difficulty ?? 'normal';
  const diffProf = DIFFICULTY_PROFILES[difficulty];

  return {
    id: cfg.id,
    name: cfg.name,
    colorHex: cfg.colorHex,
    colorNum: cfg.colorNum,
    weapon: cfg.weapon,
    skill: cfg.skill,
    difficulty,
    pos: spawnPos.clone(),
    vel: new THREE.Vector3(),
    yaw: Math.random() * Math.PI * 2,
    grounded: true,
    health: diffProf.maxHealth,
    maxHealth: diffProf.maxHealth,
    shield: diffProf.startShield,
    maxShield: 60,
    alive: true,
    respawnTimer: 0,
    kills: 0,
    deaths: 0,
    score: 0,
    damageDealt: 0,
    fireCooldown: 0.9 + Math.random() * 0.7,
    ammoInMag: magCapacity,
    magCapacity,
    reloadTimer: 0,
    reloadDuration: 1.45,
    fireAnimTimer: 0,
    strafeDir: Math.random() > 0.5 ? 1 : -1,
    strafeTimer: 1 + Math.random() * 1.5,
    jumpCooldown: 1.2 + Math.random() * 2,
    airJumpsLeft: 1,
    slideTimer: 0,
    slideCooldown: 2 + Math.random() * 3,
    currentWaypointId: Math.floor(Math.random() * 24),
    prevWaypointId: -1,
    stuckTimer: 0,
    lastCheckPos: spawnPos.clone(),
    activePowerUps: {},
    hitFlashTimer: 0,
    group,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArmGroup: leftArmBuilt.armGroup,
    rightArmGroup: rightArmBuilt.armGroup,
    leftHandFx: leftArmBuilt.handFx,
    rightHandFx: rightArmBuilt.handFx,
    gunGroup,
    gunMag,
    reloadHoloRing,
    reloadInnerRing,
    reloadBeam,
    reloadOrbA,
    reloadOrbB,
    headMesh,
    torsoMesh,
    shieldAura,
    bodyHitbox,
    headHitbox,
    muzzleObj,
  };
}

export function hasLineOfSight(
  from: THREE.Vector3,
  to: THREE.Vector3,
  arenaMeshes: THREE.Object3D[]
): boolean {
  _losOrigin.copy(from);
  _losTarget.copy(to).sub(_losOrigin);
  const dist = _losTarget.length();
  if (dist < 0.1) return true;
  _losTarget.divideScalar(dist);
  _raycaster.set(_losOrigin, _losTarget);
  _raycaster.near = 0.2;
  _raycaster.far = dist - 0.35;
  const hits = _raycaster.intersectObjects(arenaMeshes, false);
  return hits.length === 0;
}

export interface TargetCandidate {
  id: string;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  alive: boolean;
}

export function updateBotAI(
  bot: BotEntity,
  dt: number,
  elapsed: number,
  arena: ArenaData,
  targets: TargetCandidate[],
  zonePos: THREE.Vector3 | null,
  onBotFire: (bot: BotEntity, targetPos: THREE.Vector3, targetId: string) => void
) {
  if (!bot.alive) {
    bot.respawnTimer -= dt;
    return;
  }

  // Power-up countdown
  POWERUP_ORDER.forEach((p) => {
    const rem = bot.activePowerUps[p];
    if (rem !== undefined) {
      if (rem - dt <= 0) {
        delete bot.activePowerUps[p];
        if (p === 'aegis') bot.shield = 0;
      } else {
        bot.activePowerUps[p] = rem - dt;
      }
    }
  });

  bot.shieldAura.visible = bot.shield > 0;
  if (bot.shieldAura.visible) {
    bot.shieldAura.rotation.y += dt * 1.4;
  }

  if (bot.hitFlashTimer > 0) {
    bot.hitFlashTimer -= dt;
    const mat = bot.torsoMesh.material as THREE.MeshPhysicalMaterial;
    mat.emissive.setHex(bot.hitFlashTimer > 0 ? 0xef4444 : 0x000000);
    mat.emissiveIntensity = bot.hitFlashTimer > 0 ? 0.65 : 0;
  }

  bot.fireCooldown = Math.max(0, bot.fireCooldown - dt);
  bot.fireAnimTimer = Math.max(0, bot.fireAnimTimer - dt);
  bot.jumpCooldown = Math.max(0, bot.jumpCooldown - dt);
  bot.slideCooldown = Math.max(0, bot.slideCooldown - dt);

  if (bot.reloadTimer > 0) {
    bot.reloadTimer = Math.max(0, bot.reloadTimer - dt);
    if (bot.reloadTimer === 0) {
      bot.ammoInMag = bot.magCapacity;
    }
  }

  bot.strafeTimer -= dt;
  if (bot.strafeTimer <= 0) {
    bot.strafeDir = Math.random() > 0.5 ? 1 : -1;
    bot.strafeTimer = 0.35 + Math.random() * 0.75;
  }

  const diffProf = DIFFICULTY_PROFILES[bot.difficulty ?? 'normal'];

  // 1. Acquire nearest visible enemy target scaled by selected difficulty
  let bestTarget: TargetCandidate | null = null;
  let bestDist = Infinity;
  const botEye = _losOrigin.set(bot.pos.x, bot.pos.y + 1.55, bot.pos.z);

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    if (!t.alive || t.id === bot.id) continue;
    const d = bot.pos.distanceTo(t.pos);
    if (d < diffProf.sightRange && d < bestDist) {
      const targetEye = new THREE.Vector3(t.pos.x, t.pos.y + 1.45, t.pos.z);
      if (hasLineOfSight(botEye, targetEye, arena.raycastMeshes)) {
        bestDist = d;
        bestTarget = t;
      }
    }
  }

  // 2. Choose movement goal (Duel strafe / Powerup / Control Zone / Waypoint patrol)
  let desiredMoveDirX = 0;
  let desiredMoveDirZ = 0;
  const speedMult = (bot.activePowerUps.overdrive ? 1.28 : 1.0) * diffProf.speedMult;

  // Check if a nearby active powerup is close & tempting
  let nearbyPowerUp: THREE.Vector3 | null = null;
  for (let i = 0; i < arena.powerUps.length; i++) {
    const pu = arena.powerUps[i];
    if (pu.active && pu.position.distanceTo(bot.pos) < 18 && Math.abs(pu.position.y - bot.pos.y) < 2.2) {
      nearbyPowerUp = pu.position;
      break;
    }
  }

  if (bestTarget) {
    // Predictive velocity-lead aiming & snap tracking scaled by difficulty
    const spec = WEAPONS[bot.weapon];
    const leadSec =
      (spec.fireMode === 'projectile'
        ? Math.min(0.45, bestDist / (spec.projectileSpeed || 44))
        : Math.min(0.08, bestDist / 260)) * diffProf.leadFactor;
    const predictedPos = new THREE.Vector3(
      bestTarget.pos.x + bestTarget.vel.x * leadSec,
      bestTarget.pos.y + bestTarget.vel.y * leadSec * 0.45,
      bestTarget.pos.z + bestTarget.vel.z * leadSec
    );

    _toTarget.subVectors(predictedPos, bot.pos);
    const targetYaw = Math.atan2(-_toTarget.x, -_toTarget.z);
    let diff = targetYaw - bot.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    bot.yaw += diff * Math.min(1, dt * (diffProf.turnSpeed + bot.skill * diffProf.skillMult * 5.5));

    // Combat movement: ideal range depends on weapon
    const idealRange =
      bot.weapon === 'scatter_shot' ? 6.5 : bot.weapon === 'rail_carbine' ? 19 : 11.5;

    _moveDir.set(-Math.sin(bot.yaw), 0, -Math.cos(bot.yaw));
    _rightDir.set(Math.cos(bot.yaw), 0, -Math.sin(bot.yaw));

    let forwardFactor = 0;
    if (bestDist > idealRange + 2.5) forwardFactor = 0.88;
    else if (bestDist < idealRange - 2.5) forwardFactor = -0.68;

    desiredMoveDirX = _moveDir.x * forwardFactor + _rightDir.x * bot.strafeDir * 0.78;
    desiredMoveDirZ = _moveDir.z * forwardFactor + _rightDir.z * bot.strafeDir * 0.78;

    // Evasion jumps, air-double-jumps, and combat slides scaled by difficulty
    if (bot.grounded && bot.jumpCooldown <= 0 && Math.random() < 0.04 * diffProf.evasionMult) {
      bot.vel.y = 8.6;
      bot.grounded = false;
      bot.airJumpsLeft = 1;
      bot.jumpCooldown = 1.15 + Math.random() * 1.4;
    } else if (
      !bot.grounded &&
      bot.airJumpsLeft > 0 &&
      bot.vel.y < 1.2 &&
      Math.random() < 0.032 * diffProf.evasionMult
    ) {
      bot.vel.y = 8.6;
      bot.airJumpsLeft = 0;
    }
    if (
      bot.grounded &&
      bot.slideCooldown <= 0 &&
      bestDist < 19 &&
      Math.random() < 0.036 * diffProf.evasionMult
    ) {
      bot.slideTimer = 0.48;
      bot.slideCooldown = 2.0 + Math.random() * 1.6;
    }

    // Emergency Aegis shield when health drops (disabled on Easy)
    if (
      diffProf.aegisTriggerHp > 0 &&
      bot.health < diffProf.aegisTriggerHp &&
      !bot.activePowerUps.aegis &&
      Math.random() < 0.015 * diffProf.evasionMult
    ) {
      bot.activePowerUps.aegis = 6;
      bot.shield = Math.max(bot.shield, 40);
    }

    // Fire weapon with magazine & reload cycle scaled by difficulty
    if (bot.reloadTimer <= 0 && bot.fireCooldown <= 0) {
      if (bot.ammoInMag <= 0) {
        bot.reloadTimer = bot.reloadDuration * 0.85;
      } else {
        const rateMult = bot.activePowerUps.overdrive ? 1.25 : 1.0;
        const baseCd = 1 / (spec.fireRate * rateMult);
        bot.fireCooldown = baseCd * (bot.weapon === 'pulse_smg' ? 1.18 : 1.05) * diffProf.fireCooldownMult;
        bot.ammoInMag--;
        bot.fireAnimTimer = 0.14;
        onBotFire(bot, predictedPos, bestTarget.id);
        if (bot.ammoInMag <= 0) {
          bot.reloadTimer = bot.reloadDuration * 0.85;
        }
      }
    }
  } else {
    // Out of combat: auto-reload partial mags so reloads are visible & snappy
    if (bot.reloadTimer <= 0 && bot.ammoInMag < Math.ceil(bot.magCapacity * 0.5)) {
      bot.reloadTimer = bot.reloadDuration * 0.85;
    }

    // Navigate via PowerUp, Control Zone, or Waypoint graph
    let navGoal: THREE.Vector3 | null = nearbyPowerUp;
    if (!navGoal && zonePos && Math.random() < 0.995) {
      if (Math.abs(zonePos.y - bot.pos.y) < 2.2 && bot.pos.distanceTo(zonePos) < 38) {
        navGoal = zonePos;
      }
    }

    if (!navGoal && arena.waypoints.length > 0) {
      bot.currentWaypointId = bot.currentWaypointId % arena.waypoints.length;
      const wp = arena.waypoints[bot.currentWaypointId];
      const distWp = Math.hypot(wp.pos.x - bot.pos.x, wp.pos.z - bot.pos.z);
      if (distWp < 2.4 && Math.abs(wp.pos.y - bot.pos.y) < 1.5) {
        const candidates = wp.neighbors.filter((n) => n !== bot.prevWaypointId);
        const pool = candidates.length > 0 ? candidates : wp.neighbors;
        bot.prevWaypointId = bot.currentWaypointId;

        if (pool.length > 0) {
          if (zonePos && Math.random() < 0.65) {
            let bestWp = pool[0];
            let bestWpDist = Infinity;
            for (const id of pool) {
              const d = arena.waypoints[id].pos.distanceTo(zonePos);
              if (d < bestWpDist) {
                bestWpDist = d;
                bestWp = id;
              }
            }
            bot.currentWaypointId = bestWp;
          } else {
            bot.currentWaypointId = pool[Math.floor(Math.random() * pool.length)];
          }
        }
      }
      navGoal = arena.waypoints[bot.currentWaypointId].pos;
    }

    if (navGoal) {
      _toTarget.subVectors(navGoal, bot.pos);
      _toTarget.y = 0;
      const len = _toTarget.length();
      if (len > 0.2) {
        desiredMoveDirX = _toTarget.x / len;
        desiredMoveDirZ = _toTarget.z / len;
        const targetYaw = Math.atan2(-desiredMoveDirX, -desiredMoveDirZ);
        let diff = targetYaw - bot.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        bot.yaw += diff * Math.min(1, dt * 8);
      }
    }

    // Stuck recovery
    bot.stuckTimer += dt;
    if (bot.stuckTimer > 1.2) {
      if (bot.pos.distanceTo(bot.lastCheckPos) < 0.8 && bot.grounded) {
        bot.vel.y = 8.4;
        bot.grounded = false;
        const wp = arena.waypoints[bot.currentWaypointId];
        if (wp.neighbors.length > 0) {
          bot.currentWaypointId = wp.neighbors[Math.floor(Math.random() * wp.neighbors.length)];
        }
      }
      bot.lastCheckPos.copy(bot.pos);
      bot.stuckTimer = 0;
    }
  }

  // Normalize desired horizontal direction
  const dLen = Math.hypot(desiredMoveDirX, desiredMoveDirZ);
  if (dLen > 0.001) {
    desiredMoveDirX /= dLen;
    desiredMoveDirZ /= dLen;
  }

  const baseSpeed = bot.slideTimer > 0 ? 15.8 * speedMult : (bestTarget ? 11.4 : 12.6) * speedMult;
  if (bot.slideTimer > 0) bot.slideTimer = Math.max(0, bot.slideTimer - dt);

  const accel = bot.grounded ? 14 : 6;
  bot.vel.x = THREE.MathUtils.damp(bot.vel.x, desiredMoveDirX * baseSpeed, accel, dt);
  bot.vel.z = THREE.MathUtils.damp(bot.vel.z, desiredMoveDirZ * baseSpeed, accel, dt);
  bot.vel.y -= 23.0 * dt;

  const { grounded } = resolveEntityPhysics(bot.pos, bot.vel, 0.48, 1.8, arena, dt);
  bot.grounded = grounded;
  if (grounded) {
    bot.airJumpsLeft = 1;
  }

  // Update 3D visual transform, stride, hand effects & tactical reload animations
  bot.group.position.copy(bot.pos);
  bot.group.rotation.y = bot.yaw;

  const horizSpeed = Math.hypot(bot.vel.x, bot.vel.z);
  if (bot.slideTimer > 0) {
    bot.bodyGroup.position.y = -0.36;
    bot.bodyGroup.rotation.x = 0.38;
  } else {
    bot.bodyGroup.position.y = THREE.MathUtils.damp(bot.bodyGroup.position.y, 0, 14, dt);
    bot.bodyGroup.rotation.x = THREE.MathUtils.damp(bot.bodyGroup.rotation.x, 0, 14, dt);
    if (bot.grounded && horizSpeed > 1) {
      const swing = Math.sin(elapsed * 12) * 0.48;
      bot.leftLeg.rotation.x = swing;
      bot.rightLeg.rotation.x = -swing;
    } else {
      bot.leftLeg.rotation.x = THREE.MathUtils.damp(bot.leftLeg.rotation.x, 0, 12, dt);
      bot.rightLeg.rotation.x = THREE.MathUtils.damp(bot.rightLeg.rotation.x, 0, 12, dt);
    }
  }

  // Reloading & Firing Arm/Hand/Gun Animations + Holographic Hand Effects
  if (bot.reloadTimer > 0) {
    const p = 1 - bot.reloadTimer / bot.reloadDuration; // 0 -> 1
    const env = Math.sin(p * Math.PI);
    const slap = p > 0.58 ? Math.sin(((p - 0.58) / 0.42) * Math.PI) : 0;

    // Tilt weapon up and across chest to swap mag clearly
    bot.gunGroup.position.set(0.16, 1.12 + slap * 0.04, -0.31);
    bot.gunGroup.rotation.set(0.45 * env - slap * 0.14, 0.58 * env, -0.45 * env);

    // Magazine drops down and snaps back in!
    const magDrop = Math.sin(Math.min(1, p / 0.65) * Math.PI);
    bot.gunMag.position.y = -0.1 - magDrop * 0.22;

    // Left support arm drops down to grab fresh mag and slaps upward; right arm holds rifle angled
    bot.leftArmGroup.rotation.set(-0.65 * env + slap * 0.55, 0.55 * env, 0.2 * env);
    bot.rightArmGroup.rotation.set(0.32 * env, 0.28 * env, -0.15 * env);

    // Glowing holographic reload rings, energy mag conduit, orbiting shards & hand cuff pulse
    const lockSpike = p > 0.72 ? Math.sin(((p - 0.72) / 0.28) * Math.PI) : 0;
    bot.reloadHoloRing.visible = true;
    bot.reloadHoloRing.rotation.z = elapsed * 5.8;
    bot.reloadHoloRing.rotation.x = Math.sin(elapsed * 3.4) * 0.42;
    bot.reloadHoloRing.scale.setScalar(0.75 + env * 0.55 + lockSpike * 0.45);

    bot.reloadInnerRing.visible = true;
    bot.reloadInnerRing.rotation.z = -elapsed * 7.6;
    bot.reloadInnerRing.rotation.y = Math.cos(elapsed * 3.9) * 0.5;
    bot.reloadInnerRing.scale.setScalar(0.7 + env * 0.45 + lockSpike * 0.5);

    bot.reloadBeam.visible = true;
    bot.reloadBeam.scale.set(1 + lockSpike * 0.7, 0.55 + env * 0.75, 1 + lockSpike * 0.7);
    bot.reloadBeam.rotation.y = elapsed * 6.5;

    const orbR = 0.22 - p * 0.08 + lockSpike * 0.08;
    const orbAng = elapsed * 8.2;
    bot.reloadOrbA.visible = true;
    bot.reloadOrbA.position.set(Math.cos(orbAng) * orbR, 0.02 + Math.sin(orbAng * 1.4) * 0.08, -0.1 + Math.sin(orbAng) * orbR);
    bot.reloadOrbA.rotation.set(elapsed * 5, elapsed * 4, 0);
    bot.reloadOrbA.scale.setScalar(0.9 + lockSpike * 0.65);

    bot.reloadOrbB.visible = true;
    bot.reloadOrbB.position.set(Math.cos(orbAng + Math.PI) * orbR, 0.02 - Math.sin(orbAng * 1.4) * 0.08, -0.1 + Math.sin(orbAng + Math.PI) * orbR);
    bot.reloadOrbB.rotation.set(-elapsed * 5, elapsed * 4, 0);
    bot.reloadOrbB.scale.setScalar(0.9 + lockSpike * 0.65);

    const handFxScale = 1.15 + env * 0.65 + lockSpike * 0.45;
    bot.leftHandFx.scale.setScalar(handFxScale);
    bot.leftHandFx.rotation.z = elapsed * 7.2;
    bot.rightHandFx.scale.setScalar(1.05 + env * 0.35 + lockSpike * 0.3);
    bot.rightHandFx.rotation.z = -elapsed * 5.4;
  } else {
    const recoilKick = bot.fireAnimTimer > 0 ? Math.sin((bot.fireAnimTimer / 0.14) * Math.PI) : 0;
    const armBob = bot.grounded && horizSpeed > 1 ? Math.sin(elapsed * 12) * 0.06 : 0;

    bot.gunGroup.position.set(0.24, 1.07 + armBob * 0.25, -0.36 + recoilKick * 0.09);
    bot.gunGroup.rotation.set(recoilKick * 0.18, 0, 0);
    bot.gunMag.position.y = -0.1;

    bot.leftArmGroup.rotation.set(armBob, 0.38, 0);
    bot.rightArmGroup.rotation.set(-armBob + recoilKick * 0.2, -0.08, 0);

    bot.reloadHoloRing.visible = false;
    bot.reloadInnerRing.visible = false;
    bot.reloadBeam.visible = false;
    bot.reloadOrbA.visible = false;
    bot.reloadOrbB.visible = false;
    const fxScale = 0.85 + recoilKick * 0.65;
    bot.leftHandFx.scale.setScalar(fxScale);
    bot.rightHandFx.scale.setScalar(fxScale);
    bot.leftHandFx.rotation.z = elapsed * 2.2;
    bot.rightHandFx.rotation.z = -elapsed * 2.2;
  }
}
