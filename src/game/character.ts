import * as THREE from 'three';
import { CHARACTER_SKINS, CharacterSkinId, SkinId, WeaponId } from './types';
import { buildWeaponMesh, BuiltWeaponMesh } from './weapons';

export interface CharacterRig {
  root: THREE.Group;
  setWeapon: (weaponId: WeaponId, skinId: SkinId) => void;
  setCharacterSkin: (charSkinId: CharacterSkinId) => void;
  triggerInspect: () => void;
  setTurntableYaw: (yaw: number) => void;
  getTurntableYaw: () => number;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

function createExtrudedPlate(
  points: Array<[number, number]>,
  depth: number,
  bevelThickness = 0.012,
  bevelSize = 0.01
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  points.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness,
  });
  geo.center();
  return geo;
}

export function createCharacterRig(): CharacterRig {
  const root = new THREE.Group();
  const turntable = new THREE.Group();
  root.add(turntable);

  const disposables: Array<{ dispose: () => void }> = [];

  // Procedural tactical carbon-weave fabric texture
  const armorCanvas = document.createElement('canvas');
  armorCanvas.width = 128;
  armorCanvas.height = 128;
  const aCtx = armorCanvas.getContext('2d');
  if (aCtx) {
    aCtx.fillStyle = '#d4dde9';
    aCtx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      for (let x = 0; x < 128; x += 8) {
        aCtx.fillStyle = (x + y) % 16 === 0 ? '#ffffff' : '#b8c4d4';
        aCtx.fillRect(x, y, 7, 7);
      }
    }
  }
  const weaveTex = new THREE.CanvasTexture(armorCanvas);
  weaveTex.colorSpace = THREE.SRGBColorSpace;
  weaveTex.wrapS = THREE.RepeatWrapping;
  weaveTex.wrapT = THREE.RepeatWrapping;
  disposables.push(weaveTex);

  const initialSkin = CHARACTER_SKINS.vanguard_cobalt;

  // Dynamic Character Skin Materials (no blocky robot look — realistic tactical operator!)
  const matArmorPrimary = new THREE.MeshPhysicalMaterial({
    map: weaveTex,
    color: new THREE.Color(initialSkin.armorHex),
    roughness: 0.34,
    metalness: 0.62,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
  });

  const matCloth = new THREE.MeshStandardMaterial({
    map: weaveTex,
    color: new THREE.Color(initialSkin.clothHex),
    roughness: 0.84,
    metalness: 0.08,
  });

  const matUndersuit = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialSkin.undersuitHex),
    roughness: 0.78,
    metalness: 0.14,
  });

  const matMetal = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialSkin.metalHex),
    roughness: 0.24,
    metalness: 0.88,
  });

  const matSkinTone = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialSkin.skinToneHex),
    roughness: 0.64,
    metalness: 0.02,
  });

  const matHair = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialSkin.hairHex),
    roughness: 0.75,
    metalness: 0.08,
  });

  const matEyes = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.2,
    metalness: 0.1,
  });

  const matVisor = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialSkin.accentHex),
    emissive: new THREE.Color(initialSkin.accentHex),
    emissiveIntensity: 1.5,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.68,
    iridescence: 0.85,
  });

  const matAccentGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialSkin.accentHex),
    emissive: new THREE.Color(initialSkin.accentHex),
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  const matPedestal = new THREE.MeshStandardMaterial({
    color: 0x0c1322,
    roughness: 0.34,
    metalness: 0.84,
  });

  disposables.push(
    matArmorPrimary,
    matCloth,
    matUndersuit,
    matMetal,
    matSkinTone,
    matHair,
    matEyes,
    matVisor,
    matAccentGlow,
    matPedestal
  );

  const addPart = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0
  ) => {
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addBridgeSegment = (
    parent: THREE.Object3D,
    start: THREE.Vector3,
    end: THREE.Vector3,
    rTop: number,
    rBot: number,
    mat: THREE.Material,
    radialSegs = 12
  ) => {
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const geo = new THREE.CylinderGeometry(rTop, rBot, len, radialSegs);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(mid);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Multi-Tier Showcase Pedestal (grounded at y = 0)
  addPart(turntable, new THREE.CylinderGeometry(0.92, 1.04, 0.1, 36), matPedestal, 0, -0.05, 0);
  addPart(turntable, new THREE.CylinderGeometry(0.76, 0.84, 0.03, 36), matUndersuit, 0, -0.005, 0);
  const pedestalRing = addPart(
    turntable,
    new THREE.TorusGeometry(0.92, 0.015, 10, 48),
    matAccentGlow,
    0,
    0.005,
    0,
    Math.PI / 2
  );

  // Character Root
  const character = new THREE.Group();
  character.position.y = 0.01;
  turntable.add(character);

  // ==========================================================
  // 1. ANATOMICAL HUMAN LEGS, CARGO PANTS, KNEE GUARDS & TACTICAL BOOTS
  // ==========================================================
  const buildLeg = (
    hipPos: THREE.Vector3,
    kneePos: THREE.Vector3,
    anklePos: THREE.Vector3,
    footYaw: number,
    sideSign: number
  ) => {
    addPart(character, new THREE.SphereGeometry(0.112, 12, 10), matUndersuit, hipPos.x, hipPos.y, hipPos.z);

    // Muscular Thigh + Tactical Cargo Pocket / Drop Holster
    addBridgeSegment(character, hipPos, kneePos, 0.118, 0.09, matCloth, 12);
    const thighMid = new THREE.Vector3().lerpVectors(hipPos, kneePos, 0.48);
    const thighDir = new THREE.Vector3().subVectors(kneePos, hipPos).normalize();
    const thighWrap = new THREE.Group();
    thighWrap.position.copy(thighMid);
    thighWrap.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), thighDir);
    character.add(thighWrap);
    // Holster / thigh pouch + strap
    addPart(thighWrap, new THREE.CylinderGeometry(0.118, 0.102, 0.06, 12), matUndersuit, 0, 0, 0);
    addPart(thighWrap, new THREE.BoxGeometry(0.065, 0.16, 0.12), matArmorPrimary, sideSign * 0.105, 0.01, 0);

    // Knee Joint + Sculpted Knee Pad
    addPart(character, new THREE.SphereGeometry(0.088, 12, 10), matUndersuit, kneePos.x, kneePos.y, kneePos.z);
    addPart(
      character,
      createExtrudedPlate(
        [
          [-0.065, -0.06],
          [0.065, -0.06],
          [0.055, 0.06],
          [0, 0.085],
          [-0.055, 0.06],
        ],
        0.045,
        0.01,
        0.008
      ),
      matArmorPrimary,
      kneePos.x,
      kneePos.y,
      kneePos.z + 0.072,
      0,
      footYaw * 0.6,
      0
    );

    // Calf + Shin Armor Plate (all seated inside shinGroup)
    addBridgeSegment(character, kneePos, anklePos, 0.09, 0.072, matCloth, 12);
    const shinMid = new THREE.Vector3().lerpVectors(kneePos, anklePos, 0.5);
    const shinDir = new THREE.Vector3().subVectors(anklePos, kneePos).normalize();
    const shinGroup = new THREE.Group();
    shinGroup.position.copy(shinMid);
    shinGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), shinDir);
    character.add(shinGroup);
    addPart(shinGroup, new THREE.CylinderGeometry(0.098, 0.08, 0.28, 10), matUndersuit, 0, 0, 0);
    addPart(shinGroup, new THREE.BoxGeometry(0.072, 0.24, 0.042), matArmorPrimary, 0, 0.01, 0.082);
    addPart(shinGroup, new THREE.BoxGeometry(0.02, 0.18, 0.03), matAccentGlow, sideSign * 0.085, 0.01, 0.01);

    // Lace-Up Combat Boot (sole flush at y = 0)
    const bootGroup = new THREE.Group();
    bootGroup.position.set(anklePos.x, 0, anklePos.z);
    bootGroup.rotation.y = footYaw;
    character.add(bootGroup);

    addPart(bootGroup, new THREE.BoxGeometry(0.165, 0.055, 0.295), matUndersuit, 0, 0.0275, 0.045);
    addPart(bootGroup, new THREE.BoxGeometry(0.17, 0.085, 0.21), matArmorPrimary, 0, 0.088, 0.015);
    addPart(bootGroup, new THREE.BoxGeometry(0.15, 0.06, 0.11), matMetal, 0, 0.068, 0.14, 0.18, 0, 0);
  };

  buildLeg(
    new THREE.Vector3(-0.155, 0.9, -0.02),
    new THREE.Vector3(-0.175, 0.5, -0.01),
    new THREE.Vector3(-0.195, 0.12, -0.08),
    -0.24,
    -1
  );
  buildLeg(
    new THREE.Vector3(0.155, 0.9, 0.02),
    new THREE.Vector3(0.17, 0.5, 0.11),
    new THREE.Vector3(0.175, 0.12, 0.06),
    0.14,
    1
  );

  // ==========================================================
  // 2. PELVIS, TACTICAL BELT & MAG POUCHES
  // ==========================================================
  addPart(character, new THREE.CylinderGeometry(0.195, 0.17, 0.18, 12), matCloth, 0, 0.96, 0);
  addPart(character, new THREE.CylinderGeometry(0.205, 0.205, 0.075, 14), matUndersuit, 0, 1.0, 0);
  addPart(character, new THREE.BoxGeometry(0.095, 0.065, 0.04), matMetal, 0, 1.0, 0.195);
  addPart(character, new THREE.BoxGeometry(0.055, 0.032, 0.044), matAccentGlow, 0, 1.0, 0.2);
  // Belt Mag Pouches
  addPart(character, new THREE.BoxGeometry(0.07, 0.11, 0.065), matArmorPrimary, -0.14, 0.99, 0.16);
  addPart(character, new THREE.BoxGeometry(0.07, 0.11, 0.065), matArmorPrimary, 0.14, 0.99, 0.16);

  // ==========================================================
  // 3. ATHLETIC HUMAN TORSO, PLATE CARRIER & DRAPED TACTICAL SCARF/SHOULDER CAPE
  // ==========================================================
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 1.04, 0);
  character.add(upperBody);

  // Tapered Athletic Torso (Fabric Tactical Shirt + Plate Carrier Vest)
  addPart(upperBody, new THREE.CylinderGeometry(0.22, 0.175, 0.44, 14), matCloth, 0, 0.24, 0);
  const vestPlateGeo = createExtrudedPlate(
    [
      [-0.17, -0.13],
      [0.17, -0.13],
      [0.23, 0.09],
      [0.16, 0.18],
      [-0.16, 0.18],
      [-0.23, 0.09],
    ],
    0.27,
    0.018,
    0.016
  );
  addPart(upperBody, vestPlateGeo, matArmorPrimary, 0, 0.34, 0.005);

  // Chest Utility Pouches, Dog-Tag / Comm Unit & Trim
  addPart(upperBody, new THREE.BoxGeometry(0.11, 0.095, 0.05), matUndersuit, -0.09, 0.25, 0.165);
  addPart(upperBody, new THREE.BoxGeometry(0.11, 0.095, 0.05), matUndersuit, 0.09, 0.25, 0.165);
  addPart(upperBody, new THREE.BoxGeometry(0.22, 0.045, 0.04), matMetal, 0, 0.42, 0.16);
  addPart(upperBody, new THREE.BoxGeometry(0.09, 0.022, 0.045), matAccentGlow, 0, 0.42, 0.165);

  // Tactile Shoulder Scarf / High Collar & Back Tactical Pack
  addPart(upperBody, new THREE.TorusGeometry(0.145, 0.045, 10, 20), matCloth, 0, 0.51, 0, Math.PI / 2);
  addPart(upperBody, new THREE.BoxGeometry(0.24, 0.28, 0.11), matUndersuit, 0, 0.34, -0.17);
  addPart(upperBody, new THREE.BoxGeometry(0.14, 0.2, 0.04), matMetal, 0, 0.35, -0.225);
  // Draped asymmetric tactical shoulder scarf on left shoulder
  const capeGeo = createExtrudedPlate(
    [
      [-0.08, 0.08],
      [0.08, 0.08],
      [0.12, -0.28],
      [-0.06, -0.34],
    ],
    0.025,
    0.008,
    0.006
  );
  addPart(upperBody, capeGeo, matCloth, -0.21, 0.36, -0.15, 0.18, 0.25, 0.18);

  // ==========================================================
  // 4. REALISTIC HUMAN HEAD, FACE, STYLED HAIR, TACTICAL VISOR & HEADSET
  // ==========================================================
  // Human Neck (natural skin tone)
  addPart(upperBody, new THREE.CylinderGeometry(0.068, 0.082, 0.16, 14), matSkinTone, 0, 0.57, 0.005);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0.015);
  upperBody.add(headGroup);

  // Cranium & Sculpted Jawline (natural human head proportions, NOT a robot box!)
  const cranium = addPart(headGroup, new THREE.SphereGeometry(0.125, 20, 16), matSkinTone, 0, 0.02, -0.005);
  cranium.scale.set(0.88, 1.05, 0.96);

  const jaw = addPart(headGroup, new THREE.BoxGeometry(0.14, 0.095, 0.13), matSkinTone, 0, -0.065, 0.025, 0.16, 0, 0);
  jaw.scale.set(1.0, 1.0, 0.95);
  // Subtle Nose Bridge & Ears
  addPart(headGroup, new THREE.BoxGeometry(0.024, 0.048, 0.032), matSkinTone, 0, -0.015, 0.125, -0.18, 0, 0);
  addPart(headGroup, new THREE.SphereGeometry(0.026, 8, 8), matSkinTone, -0.11, -0.005, 0);
  addPart(headGroup, new THREE.SphereGeometry(0.026, 8, 8), matSkinTone, 0.11, -0.005, 0);

  // Stylized Swept Hair (Undercut + Swept Front Crest)
  const hairCap = addPart(headGroup, new THREE.SphereGeometry(0.132, 18, 14), matHair, 0, 0.045, -0.018);
  hairCap.scale.set(0.9, 0.92, 0.98);
  addPart(headGroup, new THREE.BoxGeometry(0.15, 0.055, 0.15), matHair, -0.015, 0.135, 0.035, -0.18, 0.12, -0.12);
  addPart(headGroup, new THREE.BoxGeometry(0.11, 0.042, 0.12), matHair, 0.03, 0.145, 0.05, -0.22, -0.14, -0.18);

  // Eyes + Sleek Translucent Tactical HUD Visor Glasses (see the human face behind them!)
  addPart(headGroup, new THREE.SphereGeometry(0.015, 8, 8), matEyes, -0.042, 0.012, 0.108);
  addPart(headGroup, new THREE.SphereGeometry(0.015, 8, 8), matEyes, 0.042, 0.012, 0.108);
  addPart(headGroup, new THREE.BoxGeometry(0.205, 0.048, 0.022), matVisor, 0, 0.015, 0.124);
  addPart(headGroup, new THREE.BoxGeometry(0.215, 0.012, 0.026), matMetal, 0, 0.04, 0.124);

  // Tactical Lower Half-Mask Gaiter (optional sleek chin collar leaving cheeks/nose/eyes human)
  addPart(headGroup, new THREE.CylinderGeometry(0.088, 0.095, 0.075, 14), matUndersuit, 0, -0.095, 0.01);

  // Over-Ear Tactical Comms Headset + Boom Mic
  addPart(headGroup, new THREE.CylinderGeometry(0.042, 0.042, 0.032, 14), matArmorPrimary, -0.122, 0.005, -0.005, 0, 0, Math.PI / 2);
  addPart(headGroup, new THREE.CylinderGeometry(0.042, 0.042, 0.032, 14), matArmorPrimary, 0.122, 0.005, -0.005, 0, 0, Math.PI / 2);
  addPart(headGroup, new THREE.CylinderGeometry(0.018, 0.018, 0.036, 12), matAccentGlow, -0.125, 0.005, -0.005, 0, 0, Math.PI / 2);
  addPart(headGroup, new THREE.CylinderGeometry(0.018, 0.018, 0.036, 12), matAccentGlow, 0.125, 0.005, -0.005, 0, 0, Math.PI / 2);
  // Overhead headset band resting flush on hair
  addPart(headGroup, new THREE.TorusGeometry(0.126, 0.012, 8, 24, Math.PI), matMetal, 0, 0.03, -0.01, 0, Math.PI / 2, 0);
  // Boom mic curving cleanly to cheek
  addPart(headGroup, new THREE.CylinderGeometry(0.005, 0.005, 0.11, 8), matMetal, -0.105, -0.04, 0.055, 1.05, 0, -0.45);

  // ==========================================================
  // 5. WEAPON PIVOT & 2-BONE IK ARTICULATED ARMS + SCULPTED GLOVED HANDS
  // ==========================================================
  // Note: Character faces +Z. Anatomical right = -X, anatomical left = +X.
  // Weapon models point their barrel toward local -Z, so ry ≈ Math.PI + 0.82 points
  // the barrel forward (+Z) and slightly across the chest (+X) toward the support hand.
  const baseWeaponPos = new THREE.Vector3(-0.04, 0.27, 0.34);
  const baseWeaponRot = new THREE.Euler(0.06, Math.PI + 0.82, -0.07);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.copy(baseWeaponPos);
  weaponPivot.rotation.copy(baseWeaponRot);
  upperBody.add(weaponPivot);

  const getWeaponGrip = (wId: WeaponId): { rGrip: THREE.Vector3; lGrip: THREE.Vector3; scale: number } => {
    if (wId === 'prism_sniper' || wId === 'hellfire_shotgun') {
      return {
        rGrip: new THREE.Vector3(0, -0.085, 0.17),
        lGrip: new THREE.Vector3(0, -0.032, -0.21),
        scale: 1.0,
      };
    }
    if (
      wId === 'vanguard_sniper' ||
      wId === 'specter_dmr' ||
      wId === 'eclipse_rail' ||
      wId === 'solaris_longbow' ||
      wId === 'phantom_amr'
    ) {
      return {
        rGrip: new THREE.Vector3(0, -0.085, 0.16),
        lGrip: new THREE.Vector3(0, -0.028, -0.2),
        scale: 1.0,
      };
    }
    if (
      wId === 'scatter_shot' ||
      wId === 'hydra_auto_shot' ||
      wId === 'titan_double' ||
      wId === 'frostbite_sg'
    ) {
      return {
        rGrip: new THREE.Vector3(0, -0.085, 0.16),
        lGrip: new THREE.Vector3(0, -0.025, -0.21),
        scale: 1.04,
      };
    }
    if (wId === 'nova_launcher' || wId === 'typhoon_rpg') {
      return {
        rGrip: new THREE.Vector3(0, -0.092, 0.12),
        lGrip: new THREE.Vector3(0, -0.035, -0.18),
        scale: 1.02,
      };
    }
    if (
      wId === 'rail_carbine' ||
      wId === 'valkyrie_ar' ||
      wId === 'ronin_rifle' ||
      wId === 'apex_laser' ||
      wId === 'abyssal_rifle'
    ) {
      return {
        rGrip: new THREE.Vector3(0, -0.085, 0.14),
        lGrip: new THREE.Vector3(0, -0.03, -0.19),
        scale: 1.04,
      };
    }
    const compact = wId === 'viper_micro';
    return {
      rGrip: new THREE.Vector3(0, -0.082, 0.11),
      lGrip: new THREE.Vector3(0, -0.028, compact ? -0.1 : -0.15),
      scale: 1.06,
    };
  };

  const upperLen = 0.295;
  const foreLen = 0.28;
  const rShoulderPos = new THREE.Vector3(-0.255, 0.42, 0.01);
  const lShoulderPos = new THREE.Vector3(0.255, 0.42, 0.01);

  interface ArticulatedArm {
    shoulderPos: THREE.Vector3;
    upperGroup: THREE.Group;
    elbowJoint: THREE.Mesh;
    foreGroup: THREE.Group;
    handGroup: THREE.Group;
  }

  const createArticulatedArm = (shoulderPos: THREE.Vector3, isRight: boolean): ArticulatedArm => {
    const sideSign = isRight ? -1 : 1;
    addPart(upperBody, new THREE.SphereGeometry(0.084, 12, 10), matCloth, shoulderPos.x, shoulderPos.y, shoulderPos.z);

    // Compact tactical shoulder pad anchored flush on shoulder
    const pauldron = new THREE.Group();
    pauldron.position.copy(shoulderPos);
    pauldron.rotation.set(0, 0, isRight ? 0.24 : -0.24);
    upperBody.add(pauldron);
    addPart(
      pauldron,
      createExtrudedPlate(
        [
          [-0.08, -0.07],
          [0.08, -0.07],
          [0.095, 0.03],
          [0, 0.075],
          [-0.095, 0.03],
        ],
        0.18,
        0.012,
        0.01
      ),
      matArmorPrimary,
      sideSign * 0.028,
      0.025,
      0
    );

    // Upper Arm Group (pivots at shoulder, extends along +Y up to upperLen)
    const upperGroup = new THREE.Group();
    upperGroup.position.copy(shoulderPos);
    upperBody.add(upperGroup);
    addPart(upperGroup, new THREE.CylinderGeometry(0.068, 0.058, upperLen, 12), matCloth, 0, upperLen * 0.5, 0);

    // Elbow Joint Sphere
    const elbowJoint = addPart(upperBody, new THREE.SphereGeometry(0.058, 10, 8), matSkinTone, 0, 0, 0);

    // Forearm Group (pivots at elbow, extends along +Y up to foreLen)
    const foreGroup = new THREE.Group();
    upperBody.add(foreGroup);
    addPart(foreGroup, new THREE.CylinderGeometry(0.054, 0.044, foreLen, 12), matSkinTone, 0, foreLen * 0.5, 0);
    addPart(foreGroup, new THREE.CylinderGeometry(0.06, 0.054, foreLen * 0.62, 10), matArmorPrimary, 0, foreLen * 0.58, 0);
    addPart(foreGroup, new THREE.BoxGeometry(0.022, foreLen * 0.45, 0.068), matMetal, sideSign * 0.042, foreLen * 0.58, 0);

    // Sculpted Gloved Hand aligned to weapon local axes
    const handGroup = new THREE.Group();
    upperBody.add(handGroup);
    if (isRight) {
      // Trigger hand wrapping around pistol grip
      addPart(handGroup, new THREE.BoxGeometry(0.058, 0.076, 0.072), matUndersuit, 0, 0, 0.008);
      addPart(handGroup, new THREE.BoxGeometry(0.056, 0.064, 0.034), matArmorPrimary, 0, -0.006, -0.032);
      addPart(handGroup, new THREE.BoxGeometry(0.024, 0.026, 0.052), matUndersuit, 0.03, 0.024, -0.006, 0.25, 0, 0);
    } else {
      // Support hand cradling underneath the handguard/forend
      addPart(handGroup, new THREE.BoxGeometry(0.072, 0.042, 0.082), matUndersuit, 0, -0.012, 0);
      addPart(handGroup, new THREE.BoxGeometry(0.026, 0.052, 0.072), matArmorPrimary, -0.036, 0.014, 0, 0, 0, -0.2);
      addPart(handGroup, new THREE.BoxGeometry(0.026, 0.044, 0.054), matUndersuit, 0.036, 0.012, 0.006, 0, 0, 0.25);
    }

    return { shoulderPos, upperGroup, elbowJoint, foreGroup, handGroup };
  };

  const rightArm = createArticulatedArm(rShoulderPos, true);
  const leftArm = createArticulatedArm(lShoulderPos, false);

  const _upAxis = new THREE.Vector3(0, 1, 0);
  const _toTarget = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _bendDir = new THREE.Vector3();
  const _elbowPos = new THREE.Vector3();
  const _segDir = new THREE.Vector3();

  const updateArmIK = (
    arm: ArticulatedArm,
    targetPos: THREE.Vector3,
    poleDir: THREE.Vector3,
    handQuat: THREE.Quaternion
  ) => {
    _toTarget.subVectors(targetPos, arm.shoulderPos);
    const rawDist = _toTarget.length();
    const maxReach = upperLen + foreLen - 0.012;
    const minReach = Math.abs(upperLen - foreLen) + 0.04;
    const d = Math.max(minReach, Math.min(maxReach, rawDist));

    if (rawDist > 0.0001) {
      _dir.copy(_toTarget).divideScalar(rawDist);
    } else {
      _dir.set(0, -1, 0);
    }

    const cosAlpha = THREE.MathUtils.clamp(
      (upperLen * upperLen + d * d - foreLen * foreLen) / (2 * upperLen * d),
      -1,
      1
    );
    const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

    _bendDir.copy(poleDir).addScaledVector(_dir, -poleDir.dot(_dir));
    if (_bendDir.lengthSq() < 0.0001) {
      _bendDir.set(0, -1, 0);
    } else {
      _bendDir.normalize();
    }

    _elbowPos
      .copy(arm.shoulderPos)
      .addScaledVector(_dir, upperLen * cosAlpha)
      .addScaledVector(_bendDir, upperLen * sinAlpha);

    // Orient upper arm shoulder -> elbow
    _segDir.subVectors(_elbowPos, arm.shoulderPos).normalize();
    arm.upperGroup.quaternion.setFromUnitVectors(_upAxis, _segDir);

    // Position elbow joint & orient forearm elbow -> target wrist
    arm.elbowJoint.position.copy(_elbowPos);
    arm.foreGroup.position.copy(_elbowPos);
    _segDir.subVectors(targetPos, _elbowPos).normalize();
    arm.foreGroup.quaternion.setFromUnitVectors(_upAxis, _segDir);

    // Position & align gloved hand onto weapon grip
    arm.handGroup.position.copy(targetPos);
    arm.handGroup.quaternion.copy(handQuat);
  };

  let currentWeaponId: WeaponId = 'pulse_smg';
  let currentSkinId: SkinId = 'signature';
  let currentCharSkinId: CharacterSkinId = 'vanguard_cobalt';
  let builtWeapon: BuiltWeaponMesh = buildWeaponMesh(currentWeaponId, currentSkinId);
  let activeGrip = getWeaponGrip(currentWeaponId);
  builtWeapon.group.scale.setScalar(activeGrip.scale);
  weaponPivot.add(builtWeapon.group);

  let turntableYaw = 0.22;
  turntable.rotation.y = turntableYaw;
  let inspectTimer = 0;
  let inspectDuration = 2.8;

  const setWeapon = (weaponId: WeaponId, skinId: SkinId) => {
    if (currentWeaponId === weaponId && currentSkinId === skinId) return;
    weaponPivot.remove(builtWeapon.group);
    builtWeapon.dispose();

    currentWeaponId = weaponId;
    currentSkinId = skinId;
    builtWeapon = buildWeaponMesh(weaponId, skinId);
    activeGrip = getWeaponGrip(weaponId);
    builtWeapon.group.scale.setScalar(activeGrip.scale);
    weaponPivot.add(builtWeapon.group);
  };

  const setCharacterSkin = (charSkinId: CharacterSkinId) => {
    if (currentCharSkinId === charSkinId) return;
    currentCharSkinId = charSkinId;
    const sk = CHARACTER_SKINS[charSkinId];
    matArmorPrimary.color.set(sk.armorHex);
    matArmorPrimary.iridescence = sk.iridescent ? 1.0 : 0;
    matArmorPrimary.iridescenceIOR = sk.iridescent ? 1.85 : 1.3;
    matArmorPrimary.clearcoat = sk.iridescent ? 1.0 : 0.45;
    matArmorPrimary.emissive.set(sk.iridescent ? sk.accentHex : '#000000');
    matArmorPrimary.emissiveIntensity = sk.iridescent ? 0.22 : 0;
    matCloth.color.set(sk.clothHex);
    matUndersuit.color.set(sk.undersuitHex);
    matMetal.color.set(sk.metalHex);
    matSkinTone.color.set(sk.skinToneHex);
    matHair.color.set(sk.hairHex);
    matVisor.color.set(sk.accentHex);
    matVisor.emissive.set(sk.accentHex);
    matAccentGlow.color.set(sk.accentHex);
    matAccentGlow.emissive.set(sk.accentHex);
  };

  const triggerInspect = () => {
    inspectDuration =
      currentWeaponId === 'hellfire_shotgun'
        ? 4.7
        : currentWeaponId === 'prism_sniper' || currentWeaponId === 'abyssal_rifle'
          ? 4.3
          : currentWeaponId === 'viper_micro'
            ? 2.3
            : 2.9;
    inspectTimer = inspectDuration;
  };

  const setTurntableYaw = (yaw: number) => {
    turntableYaw = yaw;
    turntable.rotation.y = turntableYaw;
  };

  const getTurntableYaw = () => turntableYaw;

  const _rTarget = new THREE.Vector3();
  const _lTarget = new THREE.Vector3();
  const _rPole = new THREE.Vector3(-0.65, -0.75, -0.2);
  const _lPole = new THREE.Vector3(0.55, -0.82, -0.15);
  const _lHandQuat = new THREE.Quaternion();
  const _dropQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, 0.2, -0.3));

  const update = (dt: number, elapsed: number) => {
    upperBody.position.y = 1.04 + Math.sin(elapsed * 2.0) * 0.008;
    headGroup.rotation.y = Math.sin(elapsed * 0.85) * 0.07;
    headGroup.rotation.x = Math.sin(elapsed * 1.35) * 0.025;
    pedestalRing.rotation.z = elapsed * 0.35;

    if (currentCharSkinId === 'hyperprism_ascendant') {
      const hue = (elapsed * 0.22) % 1;
      matAccentGlow.emissive.setHSL(hue, 0.92, 0.58);
      matAccentGlow.color.setHSL((hue + 0.08) % 1, 0.9, 0.72);
      matVisor.emissive.setHSL((hue + 0.14) % 1, 0.95, 0.6);
      matVisor.color.setHSL((hue + 0.14) % 1, 0.9, 0.7);
      matArmorPrimary.emissive.setHSL((hue + 0.55) % 1, 0.85, 0.45);
      matArmorPrimary.emissiveIntensity = 0.24 + Math.sin(elapsed * 3.2) * 0.08;
    }

    let inspectOpen = 0;
    if (inspectTimer > 0) {
      inspectTimer = Math.max(0, inspectTimer - dt);
      const p = 1 - inspectTimer / inspectDuration;
      const env =
        Math.sin(Math.min(1, p / 0.15) * Math.PI * 0.5) *
        Math.sin(Math.min(1, (1 - p) / 0.16) * Math.PI * 0.5);
      inspectOpen = env;

      if (currentWeaponId === 'hellfire_shotgun') {
        // Volcanic Lava Showcase: raises gun high and rolls to show erupting core, lava plumes & molten drum
        weaponPivot.position.set(
          baseWeaponPos.x + env * 0.06,
          baseWeaponPos.y + env * 0.15,
          baseWeaponPos.z + env * 0.18
        );
        weaponPivot.rotation.set(
          baseWeaponRot.x + Math.sin(p * Math.PI * 2) * 0.32,
          baseWeaponRot.y - env * 0.7 + Math.sin(p * Math.PI * 2) * 0.36,
          baseWeaponRot.z + Math.sin(p * Math.PI * 1.5) * 0.48
        );
      } else if (currentWeaponId === 'abyssal_rifle') {
        // Fluid Leviathan Hydro-Surge sweep
        weaponPivot.position.set(
          baseWeaponPos.x + Math.sin(p * Math.PI * 2) * 0.04,
          baseWeaponPos.y + env * 0.12 + Math.cos(p * Math.PI * 3) * 0.02,
          baseWeaponPos.z + env * 0.16
        );
        weaponPivot.rotation.set(
          baseWeaponRot.x + Math.sin(p * Math.PI) * 0.22,
          baseWeaponRot.y - Math.sin(p * Math.PI * 2) * 0.65,
          baseWeaponRot.z + env * 0.35
        );
      } else if (currentWeaponId === 'viper_micro') {
        // Crisp 360 SMG wrist-twirl showcase
        weaponPivot.position.set(
          baseWeaponPos.x + env * 0.04,
          baseWeaponPos.y + env * 0.13,
          baseWeaponPos.z + env * 0.14
        );
        weaponPivot.rotation.set(
          baseWeaponRot.x + Math.sin(p * Math.PI * 2) * 0.2,
          baseWeaponRot.y - env * 0.45,
          baseWeaponRot.z + THREE.MathUtils.smoothstep(p, 0.1, 0.8) * Math.PI * 2
        );
      } else if (currentWeaponId === 'ronin_rifle') {
        // Diagonal katana-blade flourish
        weaponPivot.position.set(
          baseWeaponPos.x + env * 0.07,
          baseWeaponPos.y + env * 0.1,
          baseWeaponPos.z + env * 0.16
        );
        weaponPivot.rotation.set(
          baseWeaponRot.x - env * 0.25,
          baseWeaponRot.y - env * 0.72,
          baseWeaponRot.z + env * 0.54
        );
      } else if (currentWeaponId === 'titan_double') {
        // Break-action pitch showcase
        weaponPivot.position.set(
          baseWeaponPos.x + env * 0.04,
          baseWeaponPos.y + env * 0.12,
          baseWeaponPos.z + env * 0.15
        );
        weaponPivot.rotation.set(
          baseWeaponRot.x - env * 0.34,
          baseWeaponRot.y - env * 0.58,
          baseWeaponRot.z + env * 0.38
        );
      } else if (currentWeaponId === 'hydra_auto_shot' || currentWeaponId === 'nova_launcher') {
        // Rotary drum underside showcase
        weaponPivot.position.set(
          baseWeaponPos.x + env * 0.05,
          baseWeaponPos.y + env * 0.14,
          baseWeaponPos.z + env * 0.14
        );
        weaponPivot.rotation.set(
          baseWeaponRot.x + env * 0.28,
          baseWeaponRot.y - env * 0.5,
          baseWeaponRot.z - env * 0.65
        );
      } else {
        // Distinct class-responsive showcase rotation
        weaponPivot.position.set(
          baseWeaponPos.x + env * 0.05,
          baseWeaponPos.y + env * 0.11,
          baseWeaponPos.z + env * 0.14
        );
        weaponPivot.rotation.set(
          baseWeaponRot.x + Math.sin(p * Math.PI * 2) * 0.22,
          baseWeaponRot.y - env * 0.55 + Math.sin(p * Math.PI * 2) * 0.28,
          baseWeaponRot.z + env * 0.24
        );
      }
    } else {
      weaponPivot.position.lerp(baseWeaponPos, Math.min(1, dt * 10));
      weaponPivot.rotation.x = THREE.MathUtils.damp(weaponPivot.rotation.x, baseWeaponRot.x, 10, dt);
      weaponPivot.rotation.y = THREE.MathUtils.damp(weaponPivot.rotation.y, baseWeaponRot.y, 10, dt);
      weaponPivot.rotation.z = THREE.MathUtils.damp(weaponPivot.rotation.z, baseWeaponRot.z, 10, dt);
    }

    builtWeapon.animate?.(elapsed, inspectOpen);

    // Solve 2-bone arm IK in upperBody space so hands always lock cleanly to weapon grips!
    _rTarget
      .copy(activeGrip.rGrip)
      .multiplyScalar(activeGrip.scale)
      .applyEuler(weaponPivot.rotation)
      .add(weaponPivot.position);

    _lTarget
      .copy(activeGrip.lGrip)
      .multiplyScalar(activeGrip.scale)
      .applyEuler(weaponPivot.rotation)
      .add(weaponPivot.position);

    // During inspect, gently lower left support hand slightly so the side profile & interior shine
    if (inspectOpen > 0.01) {
      _lTarget.x += inspectOpen * 0.12;
      _lTarget.y -= inspectOpen * 0.14;
      _lTarget.z -= inspectOpen * 0.12;
    }

    _lHandQuat.copy(weaponPivot.quaternion);
    if (inspectOpen > 0.01) {
      _lHandQuat.slerp(_dropQuat, inspectOpen * 0.65);
    }

    updateArmIK(rightArm, _rTarget, _rPole, weaponPivot.quaternion);
    updateArmIK(leftArm, _lTarget, _lPole, _lHandQuat);
  };

  const dispose = () => {
    builtWeapon.dispose();
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    setWeapon,
    setCharacterSkin,
    triggerInspect,
    setTurntableYaw,
    getTurntableYaw,
    update,
    dispose,
  };
}
