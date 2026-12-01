import * as THREE from 'three';
import { MAP_ORDER, MAPS, MapId, MapLayoutId, PowerUpType } from './types';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface RampCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yLow: number;
  yHigh: number;
  axis: 'x' | 'z';
  dir: 1 | -1; // +1 means y increases as axis increases; -1 means y increases as axis decreases
}

export interface JumpPad {
  x: number;
  y: number;
  z: number;
  radius: number;
  boostY: number;
  boostHorizontal?: THREE.Vector3;
  ringMesh: THREE.Mesh;
}

export interface PowerUpNode {
  id: string;
  type: PowerUpType;
  position: THREE.Vector3;
  active: boolean;
  respawnTimer: number;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
}

export interface ZoneLocation {
  label: string;
  position: THREE.Vector3;
  radius: number;
}

export interface Waypoint {
  id: number;
  pos: THREE.Vector3;
  neighbors: number[];
}

export interface WallRunSurface {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  normalX: number;
  normalZ: number;
}

export interface ArenaTheme {
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  rimColor: number;
  rimIntensity: number;
}

export interface ArenaData {
  mapId: MapId;
  theme: ArenaTheme;
  loadoutSpot: THREE.Vector3;
  group: THREE.Group;
  raycastMeshes: THREE.Object3D[];
  boxes: BoxCollider[];
  ramps: RampCollider[];
  wallRuns: WallRunSurface[];
  jumpPads: JumpPad[];
  powerUps: PowerUpNode[];
  spawnPoints: THREE.Vector3[];
  zoneLocations: ZoneLocation[];
  zoneRingMesh: THREE.Mesh;
  zoneBeamMesh: THREE.Mesh;
  waypoints: Waypoint[];
  arenaHalfSize: number;
  update: (
    dt: number,
    elapsed: number,
    zonePos: THREE.Vector3 | null,
    zoneColor: number,
    hidePickups?: boolean
  ) => void;
  dispose: () => void;
}

interface MapVisualConfig {
  theme: ArenaTheme;
  floorBase: string;
  floorLine: string;
  floorAccent: string;
  floorPattern: 'grid' | 'sandstone' | 'ice' | 'forge' | 'jade' | 'obsidian' | 'helipad' | 'circuit' | 'marble' | 'hazard';
  deckBase: string;
  deckLine: string;
  deckAccent: string;
  wallBase: string;
  wallLine: string;
  coverColor: number;
  trimPrimary: number;
  trimSecondary: number;
  outerGroundColor: number;
  skylineColor: number;
  roughnessFloor: number;
  metalnessFloor: number;
  roughnessDeck: number;
  metalnessDeck: number;
  landmarkStyle:
    | 'stadium_pylons'
    | 'solar_obelisks'
    | 'ice_spires'
    | 'blast_furnaces'
    | 'jade_monoliths'
    | 'plasma_keeps'
    | 'city_skyline'
    | 'server_pillars'
    | 'reactor_towers'
    | 'pagoda_arches'
    | 'toxic_vats';
}

const MAP_CONFIGS: Record<MapId, MapVisualConfig> = {
  neon_nexus: {
    theme: {
      skyColor: 0x0b1220,
      fogColor: 0x0b1220,
      fogDensity: 0.008,
      hemiSky: 0x93c5fd,
      hemiGround: 0x1e293b,
      hemiIntensity: 0.82,
      sunColor: 0xfff1e0,
      sunIntensity: 1.85,
      sunPos: [28, 46, 22],
      rimColor: 0x38bdf8,
      rimIntensity: 0.72,
    },
    floorBase: '#161f30',
    floorLine: '#273652',
    floorAccent: '#22d3ee',
    floorPattern: 'grid',
    deckBase: '#1e293b',
    deckLine: '#334155',
    deckAccent: '#f97316',
    wallBase: '#212c40',
    wallLine: '#384968',
    coverColor: 0x334155,
    trimPrimary: 0x22d3ee,
    trimSecondary: 0xf97316,
    outerGroundColor: 0x0a101c,
    skylineColor: 0x131d30,
    roughnessFloor: 0.68,
    metalnessFloor: 0.22,
    roughnessDeck: 0.42,
    metalnessDeck: 0.56,
    landmarkStyle: 'stadium_pylons',
  },
  solar_spire: {
    theme: {
      skyColor: 0x3b2314,
      fogColor: 0x4a2c18,
      fogDensity: 0.0075,
      hemiSky: 0xfde68a,
      hemiGround: 0x78350f,
      hemiIntensity: 0.9,
      sunColor: 0xffedd5,
      sunIntensity: 2.2,
      sunPos: [34, 48, 18],
      rimColor: 0xf59e0b,
      rimIntensity: 0.65,
    },
    floorBase: '#8c6239',
    floorLine: '#6e4a28',
    floorAccent: '#fbbf24',
    floorPattern: 'sandstone',
    deckBase: '#a87849',
    deckLine: '#7c532c',
    deckAccent: '#fde047',
    wallBase: '#7c5534',
    wallLine: '#593b21',
    coverColor: 0xb4824f,
    trimPrimary: 0xfbbf24,
    trimSecondary: 0xea580c,
    outerGroundColor: 0x452a18,
    skylineColor: 0x6b4528,
    roughnessFloor: 0.85,
    metalnessFloor: 0.08,
    roughnessDeck: 0.65,
    metalnessDeck: 0.28,
    landmarkStyle: 'solar_obelisks',
  },
  glacier_outpost: {
    theme: {
      skyColor: 0x0e243b,
      fogColor: 0x14324f,
      fogDensity: 0.0075,
      hemiSky: 0xe0f2fe,
      hemiGround: 0x1e3a5f,
      hemiIntensity: 1.0,
      sunColor: 0xf0f9ff,
      sunIntensity: 1.95,
      sunPos: [-28, 44, 26],
      rimColor: 0x38bdf8,
      rimIntensity: 0.85,
    },
    floorBase: '#cbd5e1',
    floorLine: '#94a3b8',
    floorAccent: '#0284c7',
    floorPattern: 'ice',
    deckBase: '#e2e8f0',
    deckLine: '#94a3b8',
    deckAccent: '#38bdf8',
    wallBase: '#475569',
    wallLine: '#64748b',
    coverColor: 0x64748b,
    trimPrimary: 0x38bdf8,
    trimSecondary: 0xe0f2fe,
    outerGroundColor: 0x1e3a5f,
    skylineColor: 0x38bdf8,
    roughnessFloor: 0.25,
    metalnessFloor: 0.18,
    roughnessDeck: 0.32,
    metalnessDeck: 0.45,
    landmarkStyle: 'ice_spires',
  },
  crimson_foundry: {
    theme: {
      skyColor: 0x1c0b0e,
      fogColor: 0x260f12,
      fogDensity: 0.009,
      hemiSky: 0xfdba74,
      hemiGround: 0x450a0a,
      hemiIntensity: 0.78,
      sunColor: 0xffedd5,
      sunIntensity: 1.75,
      sunPos: [25, 42, -25],
      rimColor: 0xef4444,
      rimIntensity: 0.9,
    },
    floorBase: '#262024',
    floorLine: '#423338',
    floorAccent: '#ef4444',
    floorPattern: 'forge',
    deckBase: '#33292e',
    deckLine: '#57424a',
    deckAccent: '#fb923c',
    wallBase: '#2b2226',
    wallLine: '#4c383e',
    coverColor: 0x473a3f,
    trimPrimary: 0xef4444,
    trimSecondary: 0xf97316,
    outerGroundColor: 0x18090a,
    skylineColor: 0x2a181c,
    roughnessFloor: 0.58,
    metalnessFloor: 0.48,
    roughnessDeck: 0.42,
    metalnessDeck: 0.68,
    landmarkStyle: 'blast_furnaces',
  },
  emerald_vault: {
    theme: {
      skyColor: 0x071e18,
      fogColor: 0x0b2921,
      fogDensity: 0.0082,
      hemiSky: 0xa7f3d0,
      hemiGround: 0x064e3b,
      hemiIntensity: 0.88,
      sunColor: 0xecfdf5,
      sunIntensity: 1.8,
      sunPos: [22, 48, 24],
      rimColor: 0x34d399,
      rimIntensity: 0.78,
    },
    floorBase: '#1d362c',
    floorLine: '#2b5243',
    floorAccent: '#34d399',
    floorPattern: 'jade',
    deckBase: '#274539',
    deckLine: '#386654',
    deckAccent: '#a3e635',
    wallBase: '#243c32',
    wallLine: '#34594a',
    coverColor: 0x2f5445,
    trimPrimary: 0x10b981,
    trimSecondary: 0xa3e635,
    outerGroundColor: 0x071712,
    skylineColor: 0x112b22,
    roughnessFloor: 0.72,
    metalnessFloor: 0.16,
    roughnessDeck: 0.5,
    metalnessDeck: 0.36,
    landmarkStyle: 'jade_monoliths',
  },
  obsidian_citadel: {
    theme: {
      skyColor: 0x0c0819,
      fogColor: 0x120b24,
      fogDensity: 0.0085,
      hemiSky: 0xe9d5ff,
      hemiGround: 0x2e1065,
      hemiIntensity: 0.76,
      sunColor: 0xf5d0fe,
      sunIntensity: 1.75,
      sunPos: [-26, 46, -22],
      rimColor: 0xc084fc,
      rimIntensity: 0.88,
    },
    floorBase: '#161229',
    floorLine: '#2d234d',
    floorAccent: '#c084fc',
    floorPattern: 'obsidian',
    deckBase: '#1f1938',
    deckLine: '#3d3069',
    deckAccent: '#f43f5e',
    wallBase: '#1b1630',
    wallLine: '#332959',
    coverColor: 0x2c224a,
    trimPrimary: 0xc084fc,
    trimSecondary: 0xf43f5e,
    outerGroundColor: 0x080612,
    skylineColor: 0x191233,
    roughnessFloor: 0.34,
    metalnessFloor: 0.58,
    roughnessDeck: 0.26,
    metalnessDeck: 0.74,
    landmarkStyle: 'plasma_keeps',
  },
  skyline_helipad: {
    theme: {
      skyColor: 0x1b263b,
      fogColor: 0x22304a,
      fogDensity: 0.0068,
      hemiSky: 0xbfdbfe,
      hemiGround: 0x1e293b,
      hemiIntensity: 0.92,
      sunColor: 0xfef3c7,
      sunIntensity: 1.9,
      sunPos: [32, 38, 28],
      rimColor: 0x60a5fa,
      rimIntensity: 0.72,
    },
    floorBase: '#2c3545',
    floorLine: '#424e63',
    floorAccent: '#facc15',
    floorPattern: 'helipad',
    deckBase: '#384357',
    deckLine: '#4f5e78',
    deckAccent: '#60a5fa',
    wallBase: '#333d4f',
    wallLine: '#495770',
    coverColor: 0x475569,
    trimPrimary: 0xfacc15,
    trimSecondary: 0x60a5fa,
    outerGroundColor: 0x0f1726,
    skylineColor: 0x1e293b,
    roughnessFloor: 0.78,
    metalnessFloor: 0.14,
    roughnessDeck: 0.55,
    metalnessDeck: 0.42,
    landmarkStyle: 'city_skyline',
  },
  circuit_grid: {
    theme: {
      skyColor: 0x030914,
      fogColor: 0x050e1f,
      fogDensity: 0.0082,
      hemiSky: 0x67e8f9,
      hemiGround: 0x082f49,
      hemiIntensity: 0.78,
      sunColor: 0xe0f2fe,
      sunIntensity: 1.65,
      sunPos: [20, 50, 20],
      rimColor: 0x00f5d4,
      rimIntensity: 0.95,
    },
    floorBase: '#091426',
    floorLine: '#0ea5e9',
    floorAccent: '#00f5d4',
    floorPattern: 'circuit',
    deckBase: '#0f1f38',
    deckLine: '#38bdf8',
    deckAccent: '#00f5d4',
    wallBase: '#0d1a30',
    wallLine: '#1d4ed8',
    coverColor: 0x172a4a,
    trimPrimary: 0x00f5d4,
    trimSecondary: 0x3b82f6,
    outerGroundColor: 0x040914,
    skylineColor: 0x0b1930,
    roughnessFloor: 0.42,
    metalnessFloor: 0.52,
    roughnessDeck: 0.3,
    metalnessDeck: 0.72,
    landmarkStyle: 'server_pillars',
  },
  canyon_reactor: {
    theme: {
      skyColor: 0x422015,
      fogColor: 0x52281b,
      fogDensity: 0.0072,
      hemiSky: 0xfed7aa,
      hemiGround: 0x7c2d12,
      hemiIntensity: 0.88,
      sunColor: 0xfff7ed,
      sunIntensity: 2.15,
      sunPos: [-32, 46, 20],
      rimColor: 0x38bdf8,
      rimIntensity: 0.75,
    },
    floorBase: '#7c3f2c',
    floorLine: '#5c2d1f',
    floorAccent: '#38bdf8',
    floorPattern: 'sandstone',
    deckBase: '#52525b',
    deckLine: '#71717a',
    deckAccent: '#38bdf8',
    wallBase: '#8a4632',
    wallLine: '#633020',
    coverColor: 0x64748b,
    trimPrimary: 0x38bdf8,
    trimSecondary: 0xfb7185,
    outerGroundColor: 0x4a2318,
    skylineColor: 0x703827,
    roughnessFloor: 0.86,
    metalnessFloor: 0.08,
    roughnessDeck: 0.38,
    metalnessDeck: 0.64,
    landmarkStyle: 'reactor_towers',
  },
  zenith_temple: {
    theme: {
      skyColor: 0x28192e,
      fogColor: 0x36203d,
      fogDensity: 0.0072,
      hemiSky: 0xfde68a,
      hemiGround: 0x4c1d95,
      hemiIntensity: 0.94,
      sunColor: 0xffedd5,
      sunIntensity: 2.0,
      sunPos: [30, 44, -24],
      rimColor: 0xf43f5e,
      rimIntensity: 0.72,
    },
    floorBase: '#d6d3d1',
    floorLine: '#a8a29e',
    floorAccent: '#e11d48',
    floorPattern: 'marble',
    deckBase: '#e7e5e4',
    deckLine: '#d6d3d1',
    deckAccent: '#fbbf24',
    wallBase: '#9f1239',
    wallLine: '#be123c',
    coverColor: 0xb91c1c,
    trimPrimary: 0xf43f5e,
    trimSecondary: 0xfbbf24,
    outerGroundColor: 0x261a2e,
    skylineColor: 0x7f1d1d,
    roughnessFloor: 0.32,
    metalnessFloor: 0.14,
    roughnessDeck: 0.28,
    metalnessDeck: 0.24,
    landmarkStyle: 'pagoda_arches',
  },
  toxic_refinery: {
    theme: {
      skyColor: 0x0b1913,
      fogColor: 0x10241b,
      fogDensity: 0.0086,
      hemiSky: 0xd9f99d,
      hemiGround: 0x14532d,
      hemiIntensity: 0.84,
      sunColor: 0xecfccb,
      sunIntensity: 1.75,
      sunPos: [26, 44, 26],
      rimColor: 0xa3e635,
      rimIntensity: 0.85,
    },
    floorBase: '#222b26',
    floorLine: '#37473e',
    floorAccent: '#a3e635',
    floorPattern: 'hazard',
    deckBase: '#2b3630',
    deckLine: '#44574d',
    deckAccent: '#facc15',
    wallBase: '#27302c',
    wallLine: '#3d4d46',
    coverColor: 0x3f4f47,
    trimPrimary: 0xa3e635,
    trimSecondary: 0xfacc15,
    outerGroundColor: 0x0a140f,
    skylineColor: 0x1a2620,
    roughnessFloor: 0.62,
    metalnessFloor: 0.44,
    roughnessDeck: 0.48,
    metalnessDeck: 0.56,
    landmarkStyle: 'toxic_vats',
  },
};

function createPatternTexture(
  baseColor: string,
  lineColor: string,
  accentColor: string,
  pattern: MapVisualConfig['floorPattern'],
  size = 512
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  // Micro surface grain
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const alpha = Math.random() * 0.045;
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const cells = 8;
  const step = size / cells;

  if (pattern === 'sandstone' || pattern === 'marble') {
    // Running-bond stone slabs
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = pattern === 'marble' ? 2 : 3;
    for (let row = 0; row < cells; row++) {
      const y = row * step;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();

      const offset = (row % 2) * (step * 0.5);
      for (let col = 0; col <= cells; col++) {
        const x = (col * step + offset) % size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + step);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, size - 20, size - 20);
  } else if (pattern === 'ice') {
    // Faceted glacial slabs & frost cracks
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2;
    for (let i = 0; i <= cells; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const sx = Math.random() * size;
      const sy = Math.random() * size;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (Math.random() - 0.5) * 140, sy + (Math.random() - 0.5) * 140);
      ctx.stroke();
    }
  } else if (pattern === 'circuit') {
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.38)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= cells; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3;
    for (let i = 0; i < 10; i++) {
      const x = ((i * 73) % cells) * step + step * 0.5;
      const y = ((i * 41) % cells) * step + step * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + step, y);
      ctx.lineTo(x + step * 1.5, y + step * 0.5);
      ctx.stroke();
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'hazard' || pattern === 'forge') {
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2.5;
    for (let i = 0; i <= cells; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
    // Diagonal plate rivets / warning dashes
    ctx.fillStyle = accentColor;
    for (let x = 0; x < cells; x += 2) {
      for (let y = 0; y < cells; y += 2) {
        ctx.fillRect(x * step + 6, y * step + 6, 12, 4);
      }
    }
  } else {
    // Tactical Grid / Obsidian / Jade / Helipad
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2;
    for (let i = 0; i <= cells; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    for (let x = 0; x < cells; x += 2) {
      for (let y = 0; y < cells; y += 2) {
        const cx = x * step;
        const cy = y * step;
        ctx.beginPath();
        ctx.moveTo(cx + 4, cy + 12);
        ctx.lineTo(cx + 4, cy + 4);
        ctx.lineTo(cx + 12, cy + 4);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRampStripeTexture(baseHex: string, chevronHex: string, trimHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = chevronHex;
  ctx.lineWidth = 6;
  for (let y = 16; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(128, y - 14);
    ctx.lineTo(232, y);
    ctx.stroke();
  }

  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 0, 12, 256);
  ctx.fillRect(244, 0, 12, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createWallRunTexture(baseHex: string, stripeHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 26, 512, 10);
  ctx.fillRect(0, 220, 512, 10);

  ctx.strokeStyle = stripeHex;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 6;
  for (let x = 32; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x - 16, 86);
    ctx.lineTo(x + 12, 128);
    ctx.lineTo(x - 16, 170);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createHelipadMarkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);

  // Outer circle
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(256, 256, 220, 0, Math.PI * 2);
  ctx.stroke();

  // Inner dashed ring
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 8;
  ctx.setLineDash([24, 16]);
  ctx.beginPath();
  ctx.arc(256, 256, 185, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Big crisp 'H'
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(164, 136, 36, 240);
  ctx.fillRect(312, 136, 36, 240);
  ctx.fillRect(164, 238, 184, 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyscraperWindowTexture(accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 16; y < 500; y += 20) {
    for (let x = 16; x < 240; x += 24) {
      const lit = Math.random();
      if (lit > 0.62) {
        ctx.fillStyle = lit > 0.9 ? accentHex : '#fde68a';
      } else {
        ctx.fillStyle = '#1e293b';
      }
      ctx.fillRect(x, y, 14, 10);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Creates a completely solid ramp wedge down to yBase (never floating over air).
 */
function createSolidRampGeometry(
  width: number,
  length: number,
  yLow: number,
  yHigh: number,
  axis: 'x' | 'z',
  dir: 1 | -1
): THREE.BufferGeometry {
  const hw = width / 2;
  const hl = length / 2;
  const yBase = Math.min(0, yLow - 0.1);
  const yNeg = dir === 1 ? yLow : yHigh;
  const yPos = dir === 1 ? yHigh : yLow;

  const p = (x: number, y: number, z: number): [number, number, number] =>
    axis === 'z' ? [x, y, z] : [z, y, x];

  const v0 = p(-hw, yBase, -hl);
  const v1 = p(hw, yBase, -hl);
  const v2 = p(hw, yBase, hl);
  const v3 = p(-hw, yBase, hl);

  const v4 = p(-hw, yNeg, -hl);
  const v5 = p(hw, yNeg, -hl);
  const v6 = p(hw, yPos, hl);
  const v7 = p(-hw, yPos, hl);

  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    ua: [number, number],
    ub: [number, number],
    uc: [number, number]
  ) => {
    positions.push(...a, ...b, ...c);
    uvs.push(...ua, ...ub, ...uc);
  };

  const pushQuad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number]
  ) => {
    pushTri(a, b, c, [0, 0], [1, 0], [1, 1]);
    pushTri(a, c, d, [0, 0], [1, 1], [0, 1]);
  };

  if (axis === 'z') {
    pushQuad(v4, v7, v6, v5); // Top slope
    pushQuad(v3, v2, v6, v7); // +Z face
    pushQuad(v1, v0, v4, v5); // -Z face
    pushQuad(v0, v3, v7, v4); // Left side solid wall
    pushQuad(v2, v1, v5, v6); // Right side solid wall
  } else {
    pushQuad(v4, v5, v6, v7); // Top slope
    pushQuad(v2, v3, v7, v6); // +X face
    pushQuad(v0, v1, v5, v4); // -X face
    pushQuad(v3, v0, v4, v7); // -Z side solid wall
    pushQuad(v1, v2, v6, v5); // +Z side solid wall
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function buildArena(renderer: THREE.WebGLRenderer, mapId: MapId = 'neon_nexus'): ArenaData {
  const spec = MAPS[mapId] ?? MAPS[MAP_ORDER[0]];
  const cfg = MAP_CONFIGS[spec.id];

  const group = new THREE.Group();
  const raycastMeshes: THREE.Object3D[] = [];
  const boxes: BoxCollider[] = [];
  const ramps: RampCollider[] = [];
  const wallRuns: WallRunSurface[] = [];
  const jumpPads: JumpPad[] = [];
  const powerUps: PowerUpNode[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const floorTex = createPatternTexture(
    cfg.floorBase,
    cfg.floorLine,
    cfg.floorAccent,
    cfg.floorPattern,
    512
  );
  floorTex.repeat.set(14, 14);
  floorTex.anisotropy = maxAniso;
  disposables.push(floorTex);

  const deckTex = createPatternTexture(
    cfg.deckBase,
    cfg.deckLine,
    cfg.deckAccent,
    cfg.floorPattern === 'sandstone' || cfg.floorPattern === 'marble' ? cfg.floorPattern : 'grid',
    512
  );
  deckTex.repeat.set(4, 4);
  deckTex.anisotropy = maxAniso;
  disposables.push(deckTex);

  const wallTex = createPatternTexture(cfg.wallBase, cfg.wallLine, cfg.floorAccent, 'grid', 512);
  wallTex.repeat.set(3, 2);
  wallTex.anisotropy = maxAniso;
  disposables.push(wallTex);

  const rampTex = createRampStripeTexture(cfg.deckBase, cfg.floorAccent, cfg.deckAccent);
  rampTex.repeat.set(1, 3);
  rampTex.anisotropy = maxAniso;
  disposables.push(rampTex);

  const wallRunTex = createWallRunTexture(cfg.wallBase, cfg.floorAccent);
  wallRunTex.repeat.set(3, 1);
  wallRunTex.anisotropy = maxAniso;
  disposables.push(wallRunTex);

  const matFloor = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: cfg.roughnessFloor,
    metalness: cfg.metalnessFloor,
  });
  const matDeck = new THREE.MeshStandardMaterial({
    map: deckTex,
    roughness: cfg.roughnessDeck,
    metalness: cfg.metalnessDeck,
  });
  const matWall = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.58,
    metalness: 0.28,
  });
  const matCover = new THREE.MeshStandardMaterial({
    color: cfg.coverColor,
    roughness: 0.48,
    metalness: 0.42,
  });
  const matTrimPrimary = new THREE.MeshStandardMaterial({
    color: cfg.trimPrimary,
    emissive: cfg.trimPrimary,
    emissiveIntensity: 0.65,
    roughness: 0.26,
    metalness: 0.65,
  });
  const matTrimSecondary = new THREE.MeshStandardMaterial({
    color: cfg.trimSecondary,
    emissive: cfg.trimSecondary,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    metalness: 0.62,
  });
  const matRamp = new THREE.MeshStandardMaterial({
    map: rampTex,
    roughness: 0.46,
    metalness: 0.4,
    side: THREE.DoubleSide,
  });
  const matOuterGround = new THREE.MeshStandardMaterial({
    color: cfg.outerGroundColor,
    roughness: 0.9,
    metalness: 0.08,
  });
  const matSkyline = new THREE.MeshStandardMaterial({
    color: cfg.skylineColor,
    roughness: 0.52,
    metalness: 0.35,
  });
  const matWallRun = new THREE.MeshStandardMaterial({
    map: wallRunTex,
    emissive: cfg.trimPrimary,
    emissiveMap: wallRunTex,
    emissiveIntensity: 0.42,
    roughness: 0.34,
    metalness: 0.62,
  });

  disposables.push(
    matFloor,
    matDeck,
    matWall,
    matCover,
    matTrimPrimary,
    matTrimSecondary,
    matRamp,
    matOuterGround,
    matSkyline,
    matWallRun
  );

  const addBox = (
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    collide = true,
    castShadow = true
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (collide) {
      raycastMeshes.push(mesh);
      boxes.push({
        minX: cx - w / 2,
        maxX: cx + w / 2,
        minY: cy - h / 2,
        maxY: cy + h / 2,
        minZ: cz - d / 2,
        maxZ: cz + d / 2,
      });
    }
    return mesh;
  };

  /**
   * Solid stepped architectural terrace extending all the way down to y = -2.
   * Zero hollow dead space beneath any elevated floor!
   */
  const addSolidTerrace = (
    cx: number,
    cz: number,
    w: number,
    topY: number,
    d: number,
    trimMat: THREE.Material = matTrimPrimary
  ) => {
    // Main solid structural base from y = -2 up to topY - 0.35
    const bodyTop = Math.max(0.1, topY - 0.35);
    const bodyH = bodyTop + 2;
    addBox(cx, -2 + bodyH / 2, cz, w, bodyH, d, matWall, true, true);

    // Sculpted top deck cap from bodyTop up to topY (flush collision)
    const capH = topY - bodyTop;
    addBox(cx, bodyTop + capH / 2, cz, w + 0.16, capH, d + 0.16, matDeck, true, true);

    // Subtle non-colliding architectural rim trim
    addBox(cx, topY - 0.08, cz - d / 2 - 0.06, w + 0.2, 0.14, 0.14, trimMat, false, false);
    addBox(cx, topY - 0.08, cz + d / 2 + 0.06, w + 0.2, 0.14, 0.14, trimMat, false, false);
  };

  /**
   * Solid grounded ramp wedge. If yLow > 0, builds a solid plinth underneath yLow down to y = -2
   * so there is zero empty gap under any ramp.
   */
  const addSolidRamp = (
    cx: number,
    cz: number,
    w: number,
    l: number,
    yLow: number,
    yHigh: number,
    axis: 'x' | 'z',
    dir: 1 | -1
  ) => {
    const spanX = axis === 'z' ? w : l;
    const spanZ = axis === 'z' ? l : w;

    if (yLow > 0.05) {
      const baseH = yLow + 2;
      addBox(cx, -2 + baseH / 2, cz, spanX, baseH, spanZ, matWall, true, true);
    }

    const geo = createSolidRampGeometry(w, l, yLow, yHigh, axis, dir);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, matRamp);
    mesh.position.set(cx, 0, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    raycastMeshes.push(mesh);

    ramps.push({
      minX: cx - spanX / 2,
      maxX: cx + spanX / 2,
      minZ: cz - spanZ / 2,
      maxZ: cz + spanZ / 2,
      yLow,
      yHigh,
      axis,
      dir,
    });
  };

  let wallRunIdSeq = 1;
  const addWallRunPanel = (
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    faces: Array<'px' | 'nx' | 'pz' | 'nz'>,
    groundedToFloor = false
  ) => {
    if (groundedToFloor) {
      const topY = cy + h / 2;
      const fullH = topY + 2;
      addBox(cx, -2 + fullH / 2, cz, w, fullH, d, matWallRun, true, true);
    } else {
      addBox(cx, cy, cz, w, h, d, matWallRun, true, true);
    }

    const minX = cx - w / 2;
    const maxX = cx + w / 2;
    const minY = cy - h / 2;
    const maxY = cy + h / 2;
    const minZ = cz - d / 2;
    const maxZ = cz + d / 2;
    faces.forEach((f) => {
      const id = `wr_${wallRunIdSeq++}`;
      if (f === 'px') {
        wallRuns.push({ id, minX: maxX, maxX: maxX + 1.3, minY, maxY, minZ, maxZ, normalX: 1, normalZ: 0 });
      } else if (f === 'nx') {
        wallRuns.push({ id, minX: minX - 1.3, maxX: minX, minY, maxY, minZ, maxZ, normalX: -1, normalZ: 0 });
      } else if (f === 'pz') {
        wallRuns.push({ id, minX, maxX, minY, maxY, minZ: maxZ, maxZ: maxZ + 1.3, normalX: 0, normalZ: 1 });
      } else if (f === 'nz') {
        wallRuns.push({ id, minX, maxX, minY, maxY, minZ: minZ - 1.3, maxZ: minZ, normalX: 0, normalZ: -1 });
      }
    });
  };

  const addJumpPad = (x: number, y: number, z: number, boostY: number, dirX = 0, dirZ = 0) => {
    const baseGeo = new THREE.CylinderGeometry(1.4, 1.6, 0.2, 24);
    const ringGeo = new THREE.TorusGeometry(1.15, 0.1, 12, 28);
    disposables.push(baseGeo, ringGeo);

    const base = new THREE.Mesh(baseGeo, matDeck);
    base.position.set(x, y + 0.1, z);
    group.add(base);

    const ringMat = new THREE.MeshStandardMaterial({
      color: cfg.trimPrimary,
      emissive: cfg.trimPrimary,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    disposables.push(ringMat);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y + 0.26, z);
    group.add(ring);

    jumpPads.push({
      x,
      y,
      z,
      radius: 1.55,
      boostY,
      boostHorizontal: dirX !== 0 || dirZ !== 0 ? new THREE.Vector3(dirX, 0, dirZ) : undefined,
      ringMesh: ring,
    });
  };

  const addPowerUp = (_id: string, _type: PowerUpType, _pos: THREE.Vector3, _colorHex: number) => {
    // Power-ups are chosen in Loadout and activated manually via [F] instead of map pickups.
  };

  const arenaHalfSize = 32;

  // Solid Main Arena Bedrock Floor (2m thick so nothing ever clips beneath y=0)
  const floorGeo = new THREE.PlaneGeometry(64, 64);
  disposables.push(floorGeo);
  const floorMesh = new THREE.Mesh(floorGeo, matFloor);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);
  raycastMeshes.push(floorMesh);

  // Extended Horizon Terrain (never floating in empty void)
  const outerGeo = new THREE.RingGeometry(42, 240, 48);
  disposables.push(outerGeo);
  const outerMesh = new THREE.Mesh(outerGeo, matOuterGround);
  outerMesh.rotation.x = -Math.PI / 2;
  outerMesh.position.y = -0.15;
  group.add(outerMesh);

  // Perimeter Retaining Walls (grounded down to y = -2)
  const wallH = 8.2;
  const wallT = 2.4;
  addBox(0, wallH / 2 - 1, -33.2, 68.8, wallH + 2, wallT, matWall);
  addBox(0, wallH / 2 - 1, 33.2, 68.8, wallH + 2, wallT, matWall);
  addBox(-33.2, wallH / 2 - 1, 0, wallT, wallH + 2, 68.8, matWall);
  addBox(33.2, wallH / 2 - 1, 0, wallT, wallH + 2, 68.8, matWall);

  // Glowing perimeter top rails
  addBox(0, wallH - 0.85, -32.2, 64, 0.26, 0.32, matTrimPrimary, false, false);
  addBox(0, wallH - 0.85, 32.2, 64, 0.26, 0.32, matTrimPrimary, false, false);
  addBox(-32.2, wallH - 0.85, 0, 0.32, 0.26, 64, matTrimSecondary, false, false);
  addBox(32.2, wallH - 0.85, 0, 0.32, 0.26, 64, matTrimSecondary, false, false);

  // Perimeter Wall-Run Track Strips (all 4 inner walls)
  addWallRunPanel(0, 2.7, -31.8, 36, 3.2, 0.4, ['pz']);
  addWallRunPanel(0, 2.7, 31.8, 36, 3.2, 0.4, ['nz']);
  addWallRunPanel(-31.8, 2.7, 0, 0.4, 3.2, 36, ['px']);
  addWallRunPanel(31.8, 2.7, 0, 0.4, 3.2, 36, ['nx']);

  // =========================================================================
  // BUILD EXTERIOR THEMED LANDMARKS (Unique Architectural Skyline per Map)
  // =========================================================================
  const buildLandmarks = (style: MapVisualConfig['landmarkStyle']) => {
    const ringAnchors: Array<[number, number, number]> = [
      [-56, -52, 36],
      [-22, -62, 44],
      [24, -60, 40],
      [56, -50, 32],
      [62, 0, 48],
      [54, 54, 34],
      [0, 64, 40],
      [-56, 54, 38],
      [-62, -4, 44],
    ];

    if (style === 'ice_spires') {
      const iceMat = new THREE.MeshPhysicalMaterial({
        color: 0xa5f3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 0.25,
        roughness: 0.14,
        metalness: 0.15,
        clearcoat: 1.0,
      });
      disposables.push(iceMat);
      ringAnchors.forEach(([tx, tz, th], i) => {
        const coneGeo = new THREE.ConeGeometry(8 + (i % 3) * 3, th, 6);
        disposables.push(coneGeo);
        const spire = new THREE.Mesh(coneGeo, iceMat);
        spire.position.set(tx, th / 2 - 2, tz);
        spire.rotation.y = i * 0.6;
        group.add(spire);
      });
    } else if (style === 'solar_obelisks') {
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.5,
        roughness: 0.2,
        metalness: 0.9,
      });
      disposables.push(goldMat);
      ringAnchors.forEach(([tx, tz, th], i) => {
        addBox(tx, th / 2 - 2, tz, 11, th, 11, matSkyline, false, false);
        const capGeo = new THREE.ConeGeometry(7.8, 10, 4);
        disposables.push(capGeo);
        const cap = new THREE.Mesh(capGeo, goldMat);
        cap.position.set(tx, th + 3, tz);
        cap.rotation.y = Math.PI / 4 + (i % 2) * 0.1;
        group.add(cap);
      });
    } else if (style === 'blast_furnaces' || style === 'reactor_towers' || style === 'toxic_vats') {
      // Glowing perimeter moat/channels + tall cylindrical cooling/furnace stacks
      const glowFloorGeo = new THREE.RingGeometry(36, 42, 48);
      disposables.push(glowFloorGeo);
      const moatMat = new THREE.MeshBasicMaterial({
        color: cfg.trimPrimary,
        transparent: true,
        opacity: 0.55,
      });
      disposables.push(moatMat);
      const moat = new THREE.Mesh(glowFloorGeo, moatMat);
      moat.rotation.x = -Math.PI / 2;
      moat.position.y = -0.05;
      group.add(moat);

      ringAnchors.forEach(([tx, tz, th], idx) => {
        const cylGeo = new THREE.CylinderGeometry(5.5, 7.5, th, 14);
        const ringGeo = new THREE.TorusGeometry(6.2, 0.6, 8, 20);
        disposables.push(cylGeo, ringGeo);
        const stack = new THREE.Mesh(cylGeo, matSkyline);
        stack.position.set(tx, th / 2 - 2, tz);
        group.add(stack);

        const glowRing = new THREE.Mesh(ringGeo, idx % 2 === 0 ? matTrimPrimary : matTrimSecondary);
        glowRing.rotation.x = Math.PI / 2;
        glowRing.position.set(tx, th - 6, tz);
        group.add(glowRing);
      });
    } else if (style === 'city_skyline') {
      const winTex = createSkyscraperWindowTexture(spec.accentHex);
      winTex.repeat.set(2, 4);
      disposables.push(winTex);
      const bldgMat = new THREE.MeshStandardMaterial({
        map: winTex,
        emissive: 0xfde68a,
        emissiveMap: winTex,
        emissiveIntensity: 0.25,
        roughness: 0.45,
        metalness: 0.4,
      });
      disposables.push(bldgMat);
      ringAnchors.forEach(([tx, tz, th], idx) => {
        const w = 14 + (idx % 3) * 4;
        const d = 14 + ((idx + 1) % 3) * 4;
        addBox(tx, th / 2 - 4, tz, w, th + 8, d, bldgMat, false, false);
        addBox(tx, th + 4.3, tz, w + 0.5, 0.5, d + 0.5, idx % 2 === 0 ? matTrimPrimary : matTrimSecondary, false, false);
      });
    } else if (style === 'pagoda_arches') {
      ringAnchors.forEach(([tx, tz, th], idx) => {
        addBox(tx, th / 2 - 2, tz, 12, th, 12, matSkyline, false, false);
        addBox(tx, th - 3, tz, 17, 1.2, 17, matTrimSecondary, false, false);
        addBox(tx, th + 2.5, tz, 11, 1.0, 11, idx % 2 === 0 ? matTrimPrimary : matTrimSecondary, false, false);
      });
    } else {
      // Stadium pylons / jade monoliths / plasma keeps / server pillars
      ringAnchors.forEach(([tx, tz, th], idx) => {
        const w = 12 + (idx % 2) * 4;
        addBox(tx, th / 2 - 2, tz, w, th, w, matSkyline, false, false);
        const stripMat = idx % 2 === 0 ? matTrimPrimary : matTrimSecondary;
        addBox(tx, th - 4, tz, w + 0.5, 0.45, w + 0.5, stripMat, false, false);
        addBox(tx, th * 0.55, tz, w + 0.35, 0.35, w + 0.35, stripMat, false, false);
      });
    }
  };
  buildLandmarks(cfg.landmarkStyle);

  // =========================================================================
  // LAYOUT-SPECIFIC SOLID ARCHITECTURE (ZERO SPACE UNDER FLOORS!)
  // =========================================================================
  const layout: MapLayoutId = spec.layout;
  let spawnPoints: THREE.Vector3[] = [];
  let zoneLocations: ZoneLocation[] = [];
  let rawNodes: Array<[number, number, number]> = [];
  let edges: Array<[number, number]> = [];
  let loadoutSpot = new THREE.Vector3(0, 0.02, 0);

  if (layout === 'citadel') {
    // -----------------------------------------------------------------------
    // LAYOUT A: TWIN BASTION CITADEL (All elevated decks solid to y = -2)
    // -----------------------------------------------------------------------
    // Solid West & East Elevated Bastions (y = 3.0m)
    addSolidTerrace(-21, 0, 12, 3.0, 26, matTrimSecondary);
    addSolidTerrace(21, 0, 12, 3.0, 26, matTrimPrimary);

    // Solid Central Bastion Plaza (y = 3.0m, X in [-15, 15], Z in [-5, 5]) — ZERO space underneath!
    addSolidTerrace(0, 0, 30, 3.0, 10, matTrimPrimary);

    // Solid Wide Ground Ramps up to West/East Bastions (Z flanks)
    addSolidRamp(-21, -18, 7, 10, 0, 3.0, 'z', 1);
    addSolidRamp(-21, 18, 7, 10, 0, 3.0, 'z', -1);
    addSolidRamp(21, -18, 7, 10, 0, 3.0, 'z', 1);
    addSolidRamp(21, 18, 7, 10, 0, 3.0, 'z', -1);

    // Solid Central North/South Ramps straight up onto the Center Bastion!
    addSolidRamp(0, -9.5, 8, 9, 0, 3.0, 'z', 1);
    addSolidRamp(0, 9.5, 8, 9, 0, 3.0, 'z', -1);

    // North & South Solid Overlook Platforms (y = 2.8m)
    addSolidTerrace(0, -24, 16, 2.8, 8, matTrimPrimary);
    addSolidRamp(-12, -24, 5.5, 8, 0, 2.8, 'x', 1);
    addSolidRamp(12, -24, 5.5, 8, 0, 2.8, 'x', -1);

    addSolidTerrace(0, 24, 16, 2.8, 8, matTrimSecondary);
    addSolidRamp(-12, 24, 5.5, 8, 0, 2.8, 'x', 1);
    addSolidRamp(12, 24, 5.5, 8, 0, 2.8, 'x', -1);

    // High Sniper Towers on West & East outer edges (y = 5.2m, solid to y=-2, reachable via jump pads)
    addSolidTerrace(-29, 0, 5.5, 5.2, 10, matTrimSecondary);
    addSolidTerrace(29, 0, 5.5, 5.2, 10, matTrimPrimary);
    addBox(-26.3, 5.7, 0, 0.45, 1.0, 5, matCover);
    addBox(26.3, 5.7, 0, 0.45, 1.0, 5, matCover);

    // Solid Grounded Wall-Run Sky Panels in Courtyards
    addWallRunPanel(-10.5, 2.8, -13.5, 0.6, 4.4, 9, ['px', 'nx'], true);
    addWallRunPanel(10.5, 2.8, 13.5, 0.6, 4.4, 9, ['px', 'nx'], true);
    addWallRunPanel(-10.5, 2.8, 13.5, 0.6, 4.4, 9, ['px', 'nx'], true);
    addWallRunPanel(10.5, 2.8, -13.5, 0.6, 4.4, 9, ['px', 'nx'], true);

    // Tactical Ground & Bastion Cover
    addBox(-7.5, 0.75, -14, 3.2, 1.5, 1.2, matCover);
    addBox(7.5, 0.75, 14, 3.2, 1.5, 1.2, matCover);
    addBox(-7.5, 0.75, 14, 3.2, 1.5, 1.2, matCover);
    addBox(7.5, 0.75, -14, 3.2, 1.5, 1.2, matCover);

    addBox(-9.5, 3.65, -3.5, 3.0, 1.3, 0.7, matCover);
    addBox(9.5, 3.65, 3.5, 3.0, 1.3, 0.7, matCover);
    addBox(-21, 3.65, -8, 3.2, 1.3, 0.9, matCover);
    addBox(21, 3.65, 8, 3.2, 1.3, 0.9, matCover);

    // Jump Pads
    addJumpPad(-29, 0, -10, 16.5, 0, 5.5);
    addJumpPad(29, 0, 10, 16.5, 0, -5.5);
    addJumpPad(-11, 0, -9, 13.2, 0, 4);
    addJumpPad(11, 0, 9, 13.2, 0, -4);

    // Power-Ups
    addPowerUp('pu_overdrive', 'overdrive', new THREE.Vector3(0, 3.0, 0), 0xf59e0b);
    addPowerUp('pu_precision_n', 'precision', new THREE.Vector3(0, 2.8, -24), 0x06b6d4);
    addPowerUp('pu_aegis_s', 'aegis', new THREE.Vector3(0, 2.8, 24), 0x10b981);
    addPowerUp('pu_overdrive_w', 'overdrive', new THREE.Vector3(-29, 5.2, 0), 0xf59e0b);
    addPowerUp('pu_aegis_e', 'aegis', new THREE.Vector3(29, 5.2, 0), 0x10b981);

    zoneLocations = [
      { label: 'Zone A · Central Citadel', position: new THREE.Vector3(0, 3.04, 0), radius: 5.2 },
      { label: 'Zone B · West Bastion', position: new THREE.Vector3(-21, 3.04, 0), radius: 4.5 },
      { label: 'Zone C · East Bastion', position: new THREE.Vector3(21, 3.04, 0), radius: 4.5 },
    ];
    loadoutSpot = new THREE.Vector3(0, 3.02, 0);

    spawnPoints = [
      new THREE.Vector3(-27, 0.1, -26),
      new THREE.Vector3(27, 0.1, 26),
      new THREE.Vector3(-27, 0.1, 26),
      new THREE.Vector3(27, 0.1, -26),
      new THREE.Vector3(-12, 0.1, -20),
      new THREE.Vector3(12, 0.1, 20),
      new THREE.Vector3(-21, 3.1, -10),
      new THREE.Vector3(21, 3.1, 10),
    ];

    rawNodes = [
      [0, 3.0, 0],     // 0: Center Citadel
      [0, 0, -16],     // 1: N Plaza
      [0, 0, 16],      // 2: S Plaza
      [-12, 0, -19],   // 3: NW Plaza
      [12, 0, -19],    // 4: NE Plaza
      [-12, 0, 19],    // 5: SW Plaza
      [12, 0, 19],     // 6: SE Plaza
      [-21, 0, -26],   // 7: W-N Ramp Base
      [-21, 3.0, -10], // 8: W Bastion N
      [-21, 3.0, 0],   // 9: W Bastion Mid
      [-21, 3.0, 10],  // 10: W Bastion S
      [-21, 0, 26],    // 11: W-S Ramp Base
      [21, 0, -26],    // 12: E-N Ramp Base
      [21, 3.0, -10],  // 13: E Bastion N
      [21, 3.0, 0],    // 14: E Bastion Mid
      [21, 3.0, 10],   // 15: E Bastion S
      [21, 0, 26],     // 16: E-S Ramp Base
      [0, 2.8, -24],   // 17: N Overlook
      [0, 2.8, 24],    // 18: S Overlook
      [-27, 0, -26],   // 19: NW Corner
      [27, 0, -26],    // 20: NE Corner
      [-27, 0, 26],    // 21: SW Corner
      [27, 0, 26],     // 22: SE Corner
    ];
    edges = [
      [0, 1], [0, 2], [0, 9], [0, 14],
      [1, 3], [1, 4], [2, 5], [2, 6],
      [3, 7], [4, 12], [5, 11], [6, 16],
      [7, 19], [12, 20], [11, 21], [16, 22],
      [7, 8], [8, 9], [9, 10], [10, 11],
      [12, 13], [13, 14], [14, 15], [15, 16],
      [3, 17], [4, 17], [5, 18], [6, 18],
    ];
  } else if (layout === 'ziggurat') {
    // -----------------------------------------------------------------------
    // LAYOUT B: 3-TIER STEPPED ZIGGURAT (Zero Space Under Any Tier!)
    // -----------------------------------------------------------------------
    // Tier 1 Base Terrace (y = 2.0m, 28 x 28)
    addSolidTerrace(0, 0, 28, 2.0, 28, matTrimSecondary);
    // Tier 2 Crown Plateau (y = 4.2m, 14 x 14)
    addSolidTerrace(0, 0, 14, 4.2, 14, matTrimPrimary);

    // 4 Wide Ground Ramps up to Tier 1 (y=0 -> y=2.0)
    addSolidRamp(0, -18, 8, 8, 0, 2.0, 'z', 1);
    addSolidRamp(0, 18, 8, 8, 0, 2.0, 'z', -1);
    addSolidRamp(-18, 0, 8, 8, 0, 2.0, 'x', 1);
    addSolidRamp(18, 0, 8, 8, 0, 2.0, 'x', -1);

    // 4 Upper Ramps from Tier 1 to Tier 2 Crown (y=2.0 -> y=4.2, solid plinth beneath!)
    addSolidRamp(0, -10.5, 6, 7, 2.0, 4.2, 'z', 1);
    addSolidRamp(0, 10.5, 6, 7, 2.0, 4.2, 'z', -1);
    addSolidRamp(-10.5, 0, 6, 7, 2.0, 4.2, 'x', 1);
    addSolidRamp(10.5, 0, 6, 7, 2.0, 4.2, 'x', -1);

    // 4 Corner Bastions (y = 3.0m) with ground ramps
    addSolidTerrace(-24, -24, 10, 3.0, 10, matTrimPrimary);
    addSolidRamp(-15, -24, 5, 8, 0, 3.0, 'x', -1);
    addSolidTerrace(24, 24, 10, 3.0, 10, matTrimPrimary);
    addSolidRamp(15, 24, 5, 8, 0, 3.0, 'x', 1);
    addSolidTerrace(-24, 24, 10, 3.0, 10, matTrimSecondary);
    addSolidRamp(-24, 15, 5, 8, 0, 3.0, 'z', 1);
    addSolidTerrace(24, -24, 10, 3.0, 10, matTrimSecondary);
    addSolidRamp(24, -15, 5, 8, 0, 3.0, 'z', -1);

    // Wall-Run Flanking Corridors
    addWallRunPanel(-19, 2.5, -13, 0.6, 4.0, 9, ['px', 'nx'], true);
    addWallRunPanel(19, 2.5, 13, 0.6, 4.0, 9, ['px', 'nx'], true);
    addWallRunPanel(-13, 2.5, 19, 9, 4.0, 0.6, ['pz', 'nz'], true);
    addWallRunPanel(13, 2.5, -19, 9, 4.0, 0.6, ['pz', 'nz'], true);

    // Cover blocks on Tier 1, Crown corners, and ground lanes
    addBox(-5.2, 4.85, -5.2, 2.2, 1.3, 1.0, matCover);
    addBox(5.2, 4.85, -5.2, 2.2, 1.3, 1.0, matCover);
    addBox(-5.2, 4.85, 5.2, 2.2, 1.3, 1.0, matCover);
    addBox(5.2, 4.85, 5.2, 2.2, 1.3, 1.0, matCover);

    addBox(-11, 2.65, -11, 2.6, 1.3, 2.6, matCover);
    addBox(11, 2.65, 11, 2.6, 1.3, 2.6, matCover);
    addBox(-11, 2.65, 11, 2.6, 1.3, 2.6, matCover);
    addBox(11, 2.65, -11, 2.6, 1.3, 2.6, matCover);

    // Jump Pads launching directly toward Crown & Corner Bastions
    addJumpPad(-25, 0, 0, 15.2, 6, 0);
    addJumpPad(25, 0, 0, 15.2, -6, 0);
    addJumpPad(0, 0, -25, 15.2, 0, 6);
    addJumpPad(0, 0, 25, 15.2, 0, -6);

    addPowerUp('pu_overdrive', 'overdrive', new THREE.Vector3(0, 4.2, 0), 0xf59e0b);
    addPowerUp('pu_precision_nw', 'precision', new THREE.Vector3(-24, 3.0, -24), 0x06b6d4);
    addPowerUp('pu_aegis_se', 'aegis', new THREE.Vector3(24, 3.0, 24), 0x10b981);
    addPowerUp('pu_precision_ne', 'precision', new THREE.Vector3(24, 3.0, -24), 0x06b6d4);
    addPowerUp('pu_aegis_sw', 'aegis', new THREE.Vector3(-24, 3.0, 24), 0x10b981);

    zoneLocations = [
      { label: 'Zone A · Ziggurat Crown', position: new THREE.Vector3(0, 4.24, 0), radius: 5.0 },
      { label: 'Zone B · NW Bastion', position: new THREE.Vector3(-24, 3.04, -24), radius: 4.5 },
      { label: 'Zone C · SE Bastion', position: new THREE.Vector3(24, 3.04, 24), radius: 4.5 },
    ];
    loadoutSpot = new THREE.Vector3(0, 4.22, 0);

    spawnPoints = [
      new THREE.Vector3(-26, 0.1, -8),
      new THREE.Vector3(26, 0.1, 8),
      new THREE.Vector3(-8, 0.1, 26),
      new THREE.Vector3(8, 0.1, -26),
      new THREE.Vector3(-24, 3.1, -24),
      new THREE.Vector3(24, 3.1, 24),
      new THREE.Vector3(-12, 2.1, 0),
      new THREE.Vector3(12, 2.1, 0),
    ];

    rawNodes = [
      [0, 4.2, 0],     // 0: Crown
      [0, 2.0, -11],   // 1: Tier 1 N
      [0, 2.0, 11],    // 2: Tier 1 S
      [-11, 2.0, 0],   // 3: Tier 1 W
      [11, 2.0, 0],    // 4: Tier 1 E
      [0, 0, -24],     // 5: N Outer
      [0, 0, 24],      // 6: S Outer
      [-24, 0, 0],     // 7: W Outer
      [24, 0, 0],      // 8: E Outer
      [-24, 3.0, -24], // 9: NW Bastion
      [24, 3.0, 24],   // 10: SE Bastion
      [-24, 3.0, 24],  // 11: SW Bastion
      [24, 3.0, -24],  // 12: NE Bastion
      [-11, 0, -24],   // 13: NW-N Approach
      [11, 0, 24],     // 14: SE-S Approach
      [-24, 0, 11],    // 15: SW-W Approach
      [24, 0, -11],    // 16: NE-E Approach
    ];
    edges = [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [1, 3], [1, 4], [2, 3], [2, 4],
      [1, 5], [2, 6], [3, 7], [4, 8],
      [5, 13], [13, 9], [6, 14], [14, 10],
      [7, 15], [15, 11], [8, 16], [16, 12],
      [5, 12], [6, 11], [7, 13], [8, 14],
    ];
  } else if (layout === 'canyon') {
    // -----------------------------------------------------------------------
    // LAYOUT C: SPLIT CANYON & CROSSING MONOLITHS (Zero Space Under Floors!)
    // -----------------------------------------------------------------------
    // Solid NW Ridge (y = 3.2m) and SE Ridge (y = 3.2m)
    addSolidTerrace(-21, -18, 18, 3.2, 22, matTrimPrimary);
    addSolidTerrace(21, 18, 18, 3.2, 22, matTrimSecondary);

    // Solid Ramps to NW & SE Ridges
    addSolidRamp(-21, -2, 8, 10, 0, 3.2, 'z', -1);
    addSolidRamp(-7, -18, 8, 10, 0, 3.2, 'x', -1);
    addSolidRamp(21, 2, 8, 10, 0, 3.2, 'z', 1);
    addSolidRamp(7, 18, 8, 10, 0, 3.2, 'x', 1);

    // Opposite Corner Low Terraces (y = 2.4m) in NE & SW
    addSolidTerrace(21, -21, 14, 2.4, 14, matTrimPrimary);
    addSolidRamp(10, -21, 6, 8, 0, 2.4, 'x', 1);
    addSolidRamp(21, -10, 6, 8, 0, 2.4, 'z', -1);

    addSolidTerrace(-21, 21, 14, 2.4, 14, matTrimSecondary);
    addSolidRamp(-10, 21, 6, 8, 0, 2.4, 'x', -1);
    addSolidRamp(-21, 10, 6, 8, 0, 2.4, 'z', 1);

    // Twin Solid Mid-Arena Canyon Monoliths flanking clear center plaza
    addSolidTerrace(-11, 0, 6, 3.6, 10, matTrimPrimary);
    addSolidTerrace(11, 0, 6, 3.6, 10, matTrimSecondary);
    addWallRunPanel(-7.8, 2.8, 0, 0.5, 3.2, 10, ['px']);
    addWallRunPanel(7.8, 2.8, 0, 0.5, 3.2, 10, ['nx']);

    // Additional Wall-Run Panels along outer lanes
    addWallRunPanel(0, 2.6, -15, 11, 3.8, 0.6, ['pz', 'nz'], true);
    addWallRunPanel(0, 2.6, 15, 11, 3.8, 0.6, ['pz', 'nz'], true);

    // Tactical Canyon Cover
    addBox(-4.5, 0.75, -6.5, 2.8, 1.5, 1.1, matCover);
    addBox(4.5, 0.75, 6.5, 2.8, 1.5, 1.1, matCover);
    addBox(-20, 3.9, -15, 3.4, 1.4, 1.0, matCover);
    addBox(20, 3.9, 15, 3.4, 1.4, 1.0, matCover);
    addBox(20, 3.1, -19, 3.0, 1.4, 1.0, matCover);
    addBox(-20, 3.1, 19, 3.0, 1.4, 1.0, matCover);

    // Jump Pads
    addJumpPad(-4, 0, 11, 15.2, -5, 0);
    addJumpPad(4, 0, -11, 15.2, 5, 0);
    addJumpPad(-27, 0, 4, 15.0, 0, -6);
    addJumpPad(27, 0, -4, 15.0, 0, 6);

    addPowerUp('pu_overdrive', 'overdrive', new THREE.Vector3(0, 0, 0), 0xf59e0b);
    addPowerUp('pu_precision_nw', 'precision', new THREE.Vector3(-21, 3.2, -18), 0x06b6d4);
    addPowerUp('pu_aegis_se', 'aegis', new THREE.Vector3(21, 3.2, 18), 0x10b981);
    addPowerUp('pu_precision_ne', 'precision', new THREE.Vector3(21, 2.4, -21), 0x06b6d4);
    addPowerUp('pu_aegis_sw', 'aegis', new THREE.Vector3(-21, 2.4, 21), 0x10b981);

    zoneLocations = [
      { label: 'Zone A · Canyon Crossroads', position: new THREE.Vector3(0, 0.04, 0), radius: 5.5 },
      { label: 'Zone B · NW Ridge', position: new THREE.Vector3(-21, 3.24, -18), radius: 4.5 },
      { label: 'Zone C · SE Ridge', position: new THREE.Vector3(21, 3.24, 18), radius: 4.5 },
    ];
    loadoutSpot = new THREE.Vector3(0, 0.02, 0);

    spawnPoints = [
      new THREE.Vector3(-27, 0.1, 0),
      new THREE.Vector3(27, 0.1, 0),
      new THREE.Vector3(0, 0.1, -26),
      new THREE.Vector3(0, 0.1, 26),
      new THREE.Vector3(-21, 3.3, -22),
      new THREE.Vector3(21, 3.3, 22),
      new THREE.Vector3(21, 2.5, -21),
      new THREE.Vector3(-21, 2.5, 21),
    ];

    rawNodes = [
      [0, 0, 0],       // 0: Center
      [0, 0, -9],      // 1: Center N
      [0, 0, 9],       // 2: Center S
      [-15, 0, -5],    // 3: W Gap
      [15, 0, 5],      // 4: E Gap
      [-21, 0, 4],     // 5: NW Ramp S Base
      [-21, 3.2, -18], // 6: NW Ridge
      [-2, 0, -18],    // 7: NW Ramp E Base
      [21, 0, -4],     // 8: SE Ramp N Base
      [21, 3.2, 18],   // 9: SE Ridge
      [2, 0, 18],      // 10: SE Ramp W Base
      [21, 2.4, -21],  // 11: NE Terrace
      [5, 0, -21],     // 12: NE W Base
      [-21, 2.4, 21],  // 13: SW Terrace
      [-5, 0, 21],     // 14: SW E Base
      [-27, 0, 0],     // 15: Far W
      [27, 0, 0],      // 16: Far E
    ];
    edges = [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [1, 7], [1, 12], [2, 10], [2, 14],
      [3, 5], [3, 15], [4, 8], [4, 16],
      [5, 6], [7, 6], [8, 9], [10, 9],
      [12, 11], [8, 11], [14, 13], [5, 13],
      [15, 5], [16, 8],
    ];
  } else if (layout === 'quad_forge') {
    // -----------------------------------------------------------------------
    // LAYOUT D: QUAD CORNER BASTIONS + CENTRAL REACTOR DAIS (Solid to y=-2)
    // -----------------------------------------------------------------------
    // Central Solid Reactor Dais (y = 2.2m, 14 x 14) with 4 cardinal ramps
    addSolidTerrace(0, 0, 14, 2.2, 14, matTrimPrimary);
    addSolidRamp(0, -10.5, 6, 7, 0, 2.2, 'z', 1);
    addSolidRamp(0, 10.5, 6, 7, 0, 2.2, 'z', -1);
    addSolidRamp(-10.5, 0, 6, 7, 0, 2.2, 'x', 1);
    addSolidRamp(10.5, 0, 6, 7, 0, 2.2, 'x', -1);

    // Four Solid Corner Foundry Bastions (y = 3.2m)
    addSolidTerrace(-22, -22, 14, 3.2, 14, matTrimSecondary);
    addSolidRamp(-11, -22, 6, 8, 0, 3.2, 'x', -1);
    addSolidRamp(-22, -11, 6, 8, 0, 3.2, 'z', -1);

    addSolidTerrace(22, -22, 14, 3.2, 14, matTrimPrimary);
    addSolidRamp(11, -22, 6, 8, 0, 3.2, 'x', 1);
    addSolidRamp(22, -11, 6, 8, 0, 3.2, 'z', -1);

    addSolidTerrace(-22, 22, 14, 3.2, 14, matTrimPrimary);
    addSolidRamp(-11, 22, 6, 8, 0, 3.2, 'x', -1);
    addSolidRamp(-22, 11, 6, 8, 0, 3.2, 'z', 1);

    addSolidTerrace(22, 22, 14, 3.2, 14, matTrimSecondary);
    addSolidRamp(11, 22, 6, 8, 0, 3.2, 'x', 1);
    addSolidRamp(22, 11, 6, 8, 0, 3.2, 'z', 1);

    // Wall-Run Channels along cardinal midlanes
    addWallRunPanel(-15, 2.6, 0, 0.6, 3.8, 10, ['px', 'nx'], true);
    addWallRunPanel(15, 2.6, 0, 0.6, 3.8, 10, ['px', 'nx'], true);
    addWallRunPanel(0, 2.6, -15, 10, 3.8, 0.6, ['pz', 'nz'], true);
    addWallRunPanel(0, 2.6, 15, 10, 3.8, 0.6, ['pz', 'nz'], true);

    // Cover Blocks
    addBox(-5.2, 2.85, -5.2, 2.4, 1.3, 1.0, matCover);
    addBox(5.2, 2.85, 5.2, 2.4, 1.3, 1.0, matCover);
    addBox(-5.2, 2.85, 5.2, 2.4, 1.3, 1.0, matCover);
    addBox(5.2, 2.85, -5.2, 2.4, 1.3, 1.0, matCover);
    addBox(-20, 3.85, -20, 3.0, 1.3, 3.0, matWall);
    addBox(20, 3.85, 20, 3.0, 1.3, 3.0, matWall);

    // Jump Pads
    addJumpPad(-28, 0, 0, 14.5, 4, 0);
    addJumpPad(28, 0, 0, 14.5, -4, 0);
    addJumpPad(0, 0, -28, 14.5, 0, 4);
    addJumpPad(0, 0, 28, 14.5, 0, -4);

    addPowerUp('pu_overdrive', 'overdrive', new THREE.Vector3(0, 2.2, 0), 0xf59e0b);
    addPowerUp('pu_precision_nw', 'precision', new THREE.Vector3(-22, 3.2, -22), 0x06b6d4);
    addPowerUp('pu_aegis_se', 'aegis', new THREE.Vector3(22, 3.2, 22), 0x10b981);
    addPowerUp('pu_precision_ne', 'precision', new THREE.Vector3(22, 3.2, -22), 0x06b6d4);
    addPowerUp('pu_aegis_sw', 'aegis', new THREE.Vector3(-22, 3.2, 22), 0x10b981);

    zoneLocations = [
      { label: 'Zone A · Reactor Core', position: new THREE.Vector3(0, 2.24, 0), radius: 5.0 },
      { label: 'Zone B · NW Forge Bastion', position: new THREE.Vector3(-22, 3.24, -22), radius: 4.5 },
      { label: 'Zone C · SE Forge Bastion', position: new THREE.Vector3(22, 3.24, 22), radius: 4.5 },
    ];
    loadoutSpot = new THREE.Vector3(0, 2.22, 0);

    spawnPoints = [
      new THREE.Vector3(-28, 0.1, 0),
      new THREE.Vector3(28, 0.1, 0),
      new THREE.Vector3(0, 0.1, -28),
      new THREE.Vector3(0, 0.1, 28),
      new THREE.Vector3(-23, 3.3, -23),
      new THREE.Vector3(23, 3.3, 23),
      new THREE.Vector3(23, 3.3, -23),
      new THREE.Vector3(-23, 3.3, 23),
    ];

    rawNodes = [
      [0, 2.2, 0],     // 0: Center Dais
      [0, 0, -20],     // 1: N Cross
      [0, 0, 20],      // 2: S Cross
      [-20, 0, 0],     // 3: W Cross
      [20, 0, 0],      // 4: E Cross
      [-22, 3.2, -22], // 5: NW Bastion
      [22, 3.2, -22],  // 6: NE Bastion
      [-22, 3.2, 22],  // 7: SW Bastion
      [22, 3.2, 22],   // 8: SE Bastion
      [-22, 0, -6],    // 9: W-NW Base
      [-22, 0, 6],     // 10: W-SW Base
      [22, 0, -6],     // 11: E-NE Base
      [22, 0, 6],      // 12: E-SE Base
      [-6, 0, -22],    // 13: N-NW Base
      [6, 0, -22],     // 14: N-NE Base
      [-6, 0, 22],     // 15: S-SW Base
      [6, 0, 22],      // 16: S-SE Base
    ];
    edges = [
      [0, 13], [0, 14], [0, 15], [0, 16],
      [0, 9], [0, 10], [0, 11], [0, 12],
      [1, 13], [1, 14], [2, 15], [2, 16],
      [3, 9], [3, 10], [4, 11], [4, 12],
      [13, 5], [9, 5], [14, 6], [11, 6],
      [15, 7], [10, 7], [16, 8], [12, 8],
    ];
  } else {
    // -----------------------------------------------------------------------
    // LAYOUT E: SKYDECK HELIPAD & TWIN PENTHOUSES (Solid to y=-2!)
    // -----------------------------------------------------------------------
    // Optional Painted Helipad H Decal on central floor
    if (cfg.floorPattern === 'helipad') {
      const heliGeo = new THREE.PlaneGeometry(18, 18);
      const heliTex = createHelipadMarkTexture();
      heliTex.anisotropy = maxAniso;
      const heliMat = new THREE.MeshStandardMaterial({
        map: heliTex,
        transparent: true,
        roughness: 0.72,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      disposables.push(heliGeo, heliTex, heliMat);
      const heliMesh = new THREE.Mesh(heliGeo, heliMat);
      heliMesh.rotation.x = -Math.PI / 2;
      heliMesh.position.y = 0.02;
      heliMesh.receiveShadow = true;
      group.add(heliMesh);
    }

    // Solid North & South Penthouse Decks (y = 3.2m)
    addSolidTerrace(0, -21, 34, 3.2, 12, matTrimPrimary);
    addSolidTerrace(0, 21, 34, 3.2, 12, matTrimSecondary);

    // Upper Radar / Server Crow's-Nests at West & East ends of Penthouses (y = 5.0m)
    addSolidTerrace(-23, -21, 10, 5.0, 12, matTrimSecondary);
    addSolidTerrace(23, 21, 10, 5.0, 12, matTrimPrimary);
    addSolidRamp(-14, -21, 6, 8, 3.2, 5.0, 'x', -1);
    addSolidRamp(14, 21, 6, 8, 3.2, 5.0, 'x', 1);

    // 4 Wide Sweeping Ramps up to North/South Penthouses
    addSolidRamp(-10, -10.5, 7, 9, 0, 3.2, 'z', -1);
    addSolidRamp(10, -10.5, 7, 9, 0, 3.2, 'z', -1);
    addSolidRamp(-10, 10.5, 7, 9, 0, 3.2, 'z', 1);
    addSolidRamp(10, 10.5, 7, 9, 0, 3.2, 'z', 1);

    // West & East Side Mezzanines (y = 2.4m)
    addSolidTerrace(-24, 0, 10, 2.4, 16, matTrimPrimary);
    addSolidRamp(-24, -12, 6, 8, 0, 2.4, 'z', 1);
    addSolidRamp(-24, 12, 6, 8, 0, 2.4, 'z', -1);

    addSolidTerrace(24, 0, 10, 2.4, 16, matTrimSecondary);
    addSolidRamp(24, -12, 6, 8, 0, 2.4, 'z', 1);
    addSolidRamp(24, 12, 6, 8, 0, 2.4, 'z', -1);

    // Twin Grounded Wall-Run Sky Walls flanking center Helipad
    addWallRunPanel(-15, 2.6, 0, 0.6, 4.0, 12, ['px', 'nx'], true);
    addWallRunPanel(15, 2.6, 0, 0.6, 4.0, 12, ['px', 'nx'], true);

    // Tactical Helipad Cover Islands (kept outside loadout camera cone!)
    addBox(-7.5, 0.75, -4.5, 2.8, 1.5, 1.2, matCover);
    addBox(7.5, 0.75, -4.5, 2.8, 1.5, 1.2, matCover);
    addBox(-7.5, 0.75, 4.5, 2.8, 1.5, 1.2, matCover);
    addBox(7.5, 0.75, 4.5, 2.8, 1.5, 1.2, matCover);
    addBox(0, 3.85, -18, 4.5, 1.3, 0.9, matCover);
    addBox(0, 3.85, 18, 4.5, 1.3, 0.9, matCover);

    // Jump Pads
    addJumpPad(0, 0, -11, 14.5, 0, -4);
    addJumpPad(0, 0, 11, 14.5, 0, 4);
    addJumpPad(-23, 0, 21, 16.0, 0, -5);
    addJumpPad(23, 0, -21, 16.0, 0, 5);

    addPowerUp('pu_overdrive', 'overdrive', new THREE.Vector3(0, 0, 0), 0xf59e0b);
    addPowerUp('pu_precision_n', 'precision', new THREE.Vector3(0, 3.2, -21), 0x06b6d4);
    addPowerUp('pu_aegis_s', 'aegis', new THREE.Vector3(0, 3.2, 21), 0x10b981);
    addPowerUp('pu_overdrive_nw', 'overdrive', new THREE.Vector3(-23, 5.0, -21), 0xf59e0b);
    addPowerUp('pu_aegis_se', 'aegis', new THREE.Vector3(23, 5.0, 21), 0x10b981);

    zoneLocations = [
      { label: 'Zone A · Center Deck', position: new THREE.Vector3(0, 0.04, 0), radius: 5.5 },
      { label: 'Zone B · North Penthouse', position: new THREE.Vector3(0, 3.24, -21), radius: 4.5 },
      { label: 'Zone C · South Penthouse', position: new THREE.Vector3(0, 3.24, 21), radius: 4.5 },
    ];
    loadoutSpot = new THREE.Vector3(0, 0.02, 0);

    spawnPoints = [
      new THREE.Vector3(-26, 0.1, -26),
      new THREE.Vector3(26, 0.1, 26),
      new THREE.Vector3(-26, 0.1, 26),
      new THREE.Vector3(26, 0.1, -26),
      new THREE.Vector3(-24, 2.5, 0),
      new THREE.Vector3(24, 2.5, 0),
      new THREE.Vector3(0, 3.3, -21),
      new THREE.Vector3(0, 3.3, 21),
    ];

    rawNodes = [
      [0, 0, 0],       // 0: Center Deck
      [0, 0, -9],      // 1: Center N
      [0, 0, 9],       // 2: Center S
      [-10, 0, -4],    // 3: W-N Approach
      [10, 0, -4],     // 4: E-N Approach
      [-10, 0, 4],     // 5: W-S Approach
      [10, 0, 4],      // 6: E-S Approach
      [-10, 3.2, -21], // 7: N Penthouse W
      [0, 3.2, -21],   // 8: N Penthouse Mid
      [10, 3.2, -21],  // 9: N Penthouse E
      [-10, 3.2, 21],  // 10: S Penthouse W
      [0, 3.2, 21],    // 11: S Penthouse Mid
      [10, 3.2, 21],   // 12: S Penthouse E
      [-24, 2.4, 0],   // 13: W Mezzanine
      [24, 2.4, 0],    // 14: E Mezzanine
      [-24, 0, -17],   // 15: W-N Ground
      [-24, 0, 17],    // 16: W-S Ground
      [24, 0, -17],    // 17: E-N Ground
      [24, 0, 17],     // 18: E-S Ground
    ];
    edges = [
      [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6],
      [3, 7], [4, 9], [5, 10], [6, 12],
      [7, 8], [8, 9], [10, 11], [11, 12],
      [15, 13], [13, 16], [17, 14], [14, 18],
      [3, 15], [5, 16], [4, 17], [6, 18],
    ];
  }

  // Control Zone Ring & Beacon Visuals
  const zoneRingGeo = new THREE.RingGeometry(4.2, 4.6, 48);
  const zoneBeamGeo = new THREE.CylinderGeometry(4.5, 4.5, 4.2, 36, 1, true);
  const zoneRingMat = new THREE.MeshBasicMaterial({
    color: cfg.trimPrimary,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const zoneBeamMat = new THREE.MeshBasicMaterial({
    color: cfg.trimPrimary,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  disposables.push(zoneRingGeo, zoneBeamGeo, zoneRingMat, zoneBeamMat);

  const zoneRingMesh = new THREE.Mesh(zoneRingGeo, zoneRingMat);
  zoneRingMesh.rotation.x = -Math.PI / 2;
  zoneRingMesh.visible = false;
  group.add(zoneRingMesh);

  const zoneBeamMesh = new THREE.Mesh(zoneBeamGeo, zoneBeamMat);
  zoneBeamMesh.visible = false;
  group.add(zoneBeamMesh);

  const waypoints: Waypoint[] = rawNodes.map(([x, y, z], id) => ({
    id,
    pos: new THREE.Vector3(x, y, z),
    neighbors: [],
  }));
  edges.forEach(([a, b]) => {
    waypoints[a].neighbors.push(b);
    waypoints[b].neighbors.push(a);
  });

  const update = (
    dt: number,
    elapsed: number,
    zonePos: THREE.Vector3 | null,
    zoneColor: number,
    hidePickups = false
  ) => {
    powerUps.forEach((pu, idx) => {
      pu.group.visible = !hidePickups;
      if (hidePickups) return;
      if (pu.active) {
        pu.coreMesh.visible = true;
        pu.coreMesh.rotation.y += dt * 1.9;
        pu.coreMesh.rotation.x = Math.sin(elapsed * 2 + idx) * 0.25;
        pu.coreMesh.position.y = 1.05 + Math.sin(elapsed * 3.1 + idx) * 0.16;
      } else {
        pu.coreMesh.visible = false;
      }
    });

    jumpPads.forEach((jp, idx) => {
      const s = 1 + Math.sin(elapsed * 4.5 + idx) * 0.08;
      jp.ringMesh.scale.set(s, s, 1);
    });

    if (zonePos) {
      zoneRingMesh.visible = true;
      zoneBeamMesh.visible = true;
      zoneRingMesh.position.set(zonePos.x, zonePos.y + 0.04, zonePos.z);
      zoneBeamMesh.position.set(zonePos.x, zonePos.y + 2.1, zonePos.z);
      zoneRingMat.color.setHex(zoneColor);
      zoneBeamMat.color.setHex(zoneColor);
      zoneBeamMat.opacity = 0.11 + Math.sin(elapsed * 4) * 0.03;
    } else {
      zoneRingMesh.visible = false;
      zoneBeamMesh.visible = false;
    }
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    mapId: spec.id,
    theme: cfg.theme,
    loadoutSpot,
    group,
    raycastMeshes,
    boxes,
    ramps,
    wallRuns,
    jumpPads,
    powerUps,
    spawnPoints,
    zoneLocations,
    zoneRingMesh,
    zoneBeamMesh,
    waypoints,
    arenaHalfSize,
    update,
    dispose,
  };
}

function getRampHeightAt(r: RampCollider, x: number, z: number): number {
  let t = 0;
  if (r.axis === 'z') {
    const clampedZ = Math.max(r.minZ, Math.min(z, r.maxZ));
    t = (clampedZ - r.minZ) / Math.max(0.001, r.maxZ - r.minZ);
  } else {
    const clampedX = Math.max(r.minX, Math.min(x, r.maxX));
    t = (clampedX - r.minX) / Math.max(0.001, r.maxX - r.minX);
  }
  if (r.dir === -1) t = 1 - t;
  return r.yLow + t * (r.yHigh - r.yLow);
}

/**
 * Upgraded multi-pass solid collision physics with substepping, ramp-to-terrace
 * smooth climbing, solid ramp side-walls, and zero-GC performance.
 */
export function resolveEntityPhysics(
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  radius: number,
  height: number,
  arena: ArenaData,
  dt: number
): { grounded: boolean; hitJumpPad: JumpPad | null } {
  const horizDist = Math.hypot(vel.x * dt, vel.z * dt);
  const substeps = Math.max(1, Math.min(4, Math.ceil(horizDist / (radius * 0.55))));
  const subDt = dt / substeps;
  const bound = arena.arenaHalfSize - radius - 0.1;
  const stepHeight = 0.58;

  for (let step = 0; step < substeps; step++) {
    pos.x += vel.x * subDt;
    pos.z += vel.z * subDt;

    // Arena perimeter clamp
    if (pos.x < -bound) {
      pos.x = -bound;
      if (vel.x < 0) vel.x = 0;
    } else if (pos.x > bound) {
      pos.x = bound;
      if (vel.x > 0) vel.x = 0;
    }
    if (pos.z < -bound) {
      pos.z = -bound;
      if (vel.z < 0) vel.z = 0;
    } else if (pos.z > bound) {
      pos.z = bound;
      if (vel.z > 0) vel.z = 0;
    }

    // Check walkable ramp surface height first so climbing onto upper terraces is seamless
    let walkableRampY = -Infinity;
    for (let i = 0; i < arena.ramps.length; i++) {
      const r = arena.ramps[i];
      if (
        pos.x + radius * 0.45 > r.minX &&
        pos.x - radius * 0.45 < r.maxX &&
        pos.z + radius * 0.45 > r.minZ &&
        pos.z - radius * 0.45 < r.maxZ
      ) {
        const rampY = getRampHeightAt(r, pos.x, pos.z);
        if (pos.y < rampY - 0.72) {
          // Entity is below the sloped surface — push out of solid ramp side-wall!
          const closestX = Math.max(r.minX, Math.min(pos.x, r.maxX));
          const closestZ = Math.max(r.minZ, Math.min(pos.z, r.maxZ));
          const dx = pos.x - closestX;
          const dz = pos.z - closestZ;
          const distSq = dx * dx + dz * dz;
          if (distSq > 0.00001 && distSq < radius * radius) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            const nx = dx / dist;
            const nz = dz / dist;
            pos.x += nx * push;
            pos.z += nz * push;
            const dot = vel.x * nx + vel.z * nz;
            if (dot < 0) {
              vel.x -= dot * nx;
              vel.z -= dot * nz;
            }
          } else if (distSq <= 0.00001) {
            const penLeft = Math.abs(pos.x - r.minX);
            const penRight = Math.abs(r.maxX - pos.x);
            const penFront = Math.abs(pos.z - r.minZ);
            const penBack = Math.abs(r.maxZ - pos.z);
            const m = Math.min(penLeft, penRight, penFront, penBack);
            if (m === penLeft) pos.x = r.minX - radius;
            else if (m === penRight) pos.x = r.maxX + radius;
            else if (m === penFront) pos.z = r.minZ - radius;
            else pos.z = r.maxZ + radius;
          }
        } else if (pos.y <= rampY + 0.65 && rampY > walkableRampY) {
          walkableRampY = rampY;
        }
      }
    }

    const effectiveFootY = Math.max(pos.y, walkableRampY);

    // 2-Pass horizontal push-out against solid boxes (eliminates corner snagging)
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < arena.boxes.length; i++) {
        const b = arena.boxes[i];
        if (effectiveFootY + stepHeight >= b.maxY || pos.y + height <= b.minY) continue;

        const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            const nx = dx / dist;
            const nz = dz / dist;
            pos.x += nx * push;
            pos.z += nz * push;
            const dot = vel.x * nx + vel.z * nz;
            if (dot < 0) {
              vel.x -= dot * nx;
              vel.z -= dot * nz;
            }
          } else {
            const penLeft = Math.abs(pos.x - b.minX);
            const penRight = Math.abs(b.maxX - pos.x);
            const penFront = Math.abs(pos.z - b.minZ);
            const penBack = Math.abs(b.maxZ - pos.z);
            const m = Math.min(penLeft, penRight, penFront, penBack);
            if (m === penLeft) pos.x = b.minX - radius;
            else if (m === penRight) pos.x = b.maxX + radius;
            else if (m === penFront) pos.z = b.minZ - radius;
            else pos.z = b.maxZ + radius;
          }
        }
      }
    }
  }

  // Vertical movement & support floor calculation
  pos.y += vel.y * dt;

  let supportY = 0;

  for (let i = 0; i < arena.boxes.length; i++) {
    const b = arena.boxes[i];
    if (
      pos.x + radius * 0.85 > b.minX &&
      pos.x - radius * 0.85 < b.maxX &&
      pos.z + radius * 0.85 > b.minZ &&
      pos.z - radius * 0.85 < b.maxZ
    ) {
      if (pos.y >= b.maxY - 0.7 && b.maxY > supportY) {
        supportY = b.maxY;
      }
      if (b.minY > 0.1 && vel.y > 0 && pos.y + height > b.minY && pos.y < b.minY) {
        pos.y = b.minY - height;
        vel.y = 0;
      }
    }
  }

  for (let i = 0; i < arena.ramps.length; i++) {
    const r = arena.ramps[i];
    if (
      pos.x + radius * 0.5 > r.minX &&
      pos.x - radius * 0.5 < r.maxX &&
      pos.z + radius * 0.5 > r.minZ &&
      pos.z - radius * 0.5 < r.maxZ
    ) {
      const rampY = getRampHeightAt(r, pos.x, pos.z);
      if (pos.y <= rampY + 0.55 && pos.y >= rampY - 0.85 && rampY > supportY) {
        supportY = rampY;
      }
    }
  }

  let grounded = false;
  if (pos.y <= supportY + 0.025 && vel.y <= 0.5) {
    pos.y = supportY;
    vel.y = 0;
    grounded = true;
  }

  // Check jump pads
  let hitJumpPad: JumpPad | null = null;
  for (let i = 0; i < arena.jumpPads.length; i++) {
    const jp = arena.jumpPads[i];
    const dx = pos.x - jp.x;
    const dz = pos.z - jp.z;
    if (dx * dx + dz * dz <= jp.radius * jp.radius && Math.abs(pos.y - jp.y) < 0.9) {
      vel.y = jp.boostY;
      if (jp.boostHorizontal) {
        vel.x += jp.boostHorizontal.x;
        vel.z += jp.boostHorizontal.z;
      }
      pos.y = jp.y + 0.25;
      grounded = false;
      hitJumpPad = jp;
      break;
    }
  }

  return { grounded, hitJumpPad };
}
