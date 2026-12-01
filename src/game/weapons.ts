import * as THREE from 'three';
import { SKINS, SkinId, WEAPONS, WeaponId } from './types';

export interface BuiltWeaponMesh {
  group: THREE.Group;
  muzzleLocal: THREE.Vector3;
  flashHex: number;
  animate?: (
    elapsed: number,
    inspectAmount?: number,
    reloadProgress?: number,
    fireKick?: number
  ) => void;
  dispose: () => void;
}

function paintWeaponSkinTexture(
  primary: string,
  secondary: string,
  accent: string,
  pattern:
    | 'shards'
    | 'stripes'
    | 'hex'
    | 'carbon'
    | 'waves'
    | 'hazard'
    | 'singularity'
    | 'devil'
    | 'water'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, primary);
    grad.addColorStop(0.55, secondary);
    grad.addColorStop(1, primary);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    if (
      pattern === 'shards' ||
      pattern === 'singularity' ||
      pattern === 'devil' ||
      pattern === 'water'
    ) {
      const palette = [accent, primary, '#ffffff', secondary];
      for (let i = 0; i < 44; i++) {
        ctx.fillStyle = palette[i % palette.length];
        ctx.globalAlpha = 0.2 + (i % 4) * 0.14;
        const sx = (i * 59) % 256;
        const sy = (i * 83) % 256;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 44, sy - 18);
        ctx.lineTo(sx + 20, sy + 34);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      for (let j = 0; j < 7; j++) {
        ctx.beginPath();
        let lx = 0;
        let ly = (j * 37) % 256;
        ctx.moveTo(lx, ly);
        while (lx < 256) {
          lx += 32;
          ly += ((lx + j * 17) % 28) - 14;
          ctx.lineTo(lx, ly);
        }
        ctx.stroke();
      }
    } else if (pattern === 'stripes') {
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = secondary;
      for (let i = -256; i < 512; i += 28) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 14, 0);
        ctx.lineTo(i + 164, 256);
        ctx.lineTo(i + 150, 256);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.75;
      for (let i = -256; i < 512; i += 56) {
        ctx.beginPath();
        ctx.moveTo(i + 7, 0);
        ctx.lineTo(i + 157, 256);
        ctx.stroke();
      }
    } else if (pattern === 'hex') {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      const step = 28;
      for (let y = 0; y < 280; y += step) {
        for (let x = 0; x < 280; x += step) {
          const ox = x + ((Math.floor(y / step) % 2) * step) / 2;
          ctx.globalAlpha = 0.25 + (((x + y) * 7) % 5) * 0.1;
          ctx.fillStyle = ((x + y) % 3 === 0) ? accent : secondary;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            const px = ox + Math.cos(a) * 12;
            const py = y + Math.sin(a) * 12;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 0.7;
          ctx.stroke();
        }
      }
    } else if (pattern === 'waves') {
      ctx.lineWidth = 4;
      for (let y = 10; y < 256; y += 22) {
        ctx.strokeStyle = y % 44 === 10 ? accent : secondary;
        ctx.globalAlpha = y % 44 === 10 ? 0.85 : 0.45;
        ctx.beginPath();
        for (let x = 0; x <= 256; x += 8) {
          const wy = y + Math.sin((x / 256) * Math.PI * 4 + y * 0.05) * 9;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
    } else if (pattern === 'hazard') {
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.82;
      for (let i = -256; i < 512; i += 36) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 16, 0);
        ctx.lineTo(i - 120, 256);
        ctx.lineTo(i - 136, 256);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = secondary;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(0, 96, 256, 64);
    } else {
      // Carbon weave + crisp racing stripe
      for (let y = 0; y < 256; y += 16) {
        for (let x = 0; x < 256; x += 16) {
          ctx.fillStyle = (x + y) % 32 === 0 ? secondary : primary;
          ctx.globalAlpha = 0.65;
          ctx.fillRect(x, y, 14, 14);
        }
      }
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = accent;
      ctx.fillRect(0, 114, 256, 12);
      ctx.fillRect(0, 132, 256, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function paintSingularityCamoTextures(): {
  albedoMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const eCtx = emissiveCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // 1. Deep Cosmic Obsidian Base + Satin Roughness Base
  const baseGrad = aCtx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#090914');
  baseGrad.addColorStop(0.35, '#191236');
  baseGrad.addColorStop(0.7, '#0a192f');
  baseGrad.addColorStop(1, '#090914');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#626262';
  rCtx.fillRect(0, 0, size, size);

  // Subtle diagonal forged-carbon micro-weave
  aCtx.strokeStyle = '#1e293b';
  aCtx.lineWidth = 1.5;
  aCtx.globalAlpha = 0.45;
  for (let i = -size; i < size * 2; i += 14) {
    aCtx.beginPath();
    aCtx.moveTo(i, 0);
    aCtx.lineTo(i + size, size);
    aCtx.stroke();
  }
  aCtx.globalAlpha = 1;

  // 2. Faceted Prismatic Crystal Armor Shards (Seamless 3x3 tiled wrap)
  const prismColors = ['#3b0764', '#1e1b4b', '#0f172a', '#164e63', '#311042'];
  const edgeColors = ['#22d3ee', '#e879f9', '#fbbf24', '#60a5fa', '#f472b6'];

  for (let i = 0; i < 42; i++) {
    const cx = ((i * 137 + 41) % size);
    const cy = ((i * 193 + 73) % size);
    const radius = 26 + (i % 5) * 14;
    const sides = 4 + (i % 3);
    const rot = (i * 0.73) % (Math.PI * 2);
    const fillHex = prismColors[i % prismColors.length];
    const rimHex = edgeColors[i % edgeColors.length];
    const isMirrorFacet = i % 2 === 0;

    // Draw wrapped across edges for seamless tiling
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -90 || px > size + 90 || py < -90 || py > size + 90) continue;

        const pts: Array<[number, number]> = [];
        for (let s = 0; s < sides; s++) {
          const ang = rot + (s / sides) * Math.PI * 2;
          const rMod = radius * (0.72 + ((i + s * 3) % 4) * 0.14);
          pts.push([px + Math.cos(ang) * rMod, py + Math.sin(ang) * rMod]);
        }

        const tracePoly = (ctx: CanvasRenderingContext2D) => {
          ctx.beginPath();
          pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
          ctx.closePath();
        };

        // Shard albedo fill + crystalline sheen
        aCtx.save();
        tracePoly(aCtx);
        const shardGrad = aCtx.createLinearGradient(px - radius, py - radius, px + radius, py + radius);
        shardGrad.addColorStop(0, fillHex);
        shardGrad.addColorStop(0.5, i % 3 === 0 ? '#4c1d95' : '#0e7490');
        shardGrad.addColorStop(1, '#09090f');
        aCtx.fillStyle = shardGrad;
        aCtx.globalAlpha = 0.85;
        aCtx.fill();
        aCtx.strokeStyle = rimHex;
        aCtx.lineWidth = 1.8;
        aCtx.globalAlpha = 0.72;
        aCtx.stroke();
        aCtx.restore();

        // Roughness contrast: mirror-polish shards vs satin base
        rCtx.save();
        tracePoly(rCtx);
        rCtx.fillStyle = isMirrorFacet ? '#161616' : '#343434';
        rCtx.fill();
        rCtx.strokeStyle = '#0c0c0c';
        rCtx.lineWidth = 2.2;
        rCtx.stroke();
        rCtx.restore();

        // Emissive crystal fracture seams on select shards
        if (i % 2 === 0) {
          eCtx.save();
          tracePoly(eCtx);
          eCtx.strokeStyle = rimHex;
          eCtx.lineWidth = i % 4 === 0 ? 2.6 : 1.5;
          eCtx.globalAlpha = i % 4 === 0 ? 0.95 : 0.65;
          eCtx.stroke();
          eCtx.restore();
        }
      }
    }
  }

  // 3. Flowing Hyperprism Energy Filigree & Molten Gold / Cyan Circuit Veins
  const veinSpecs = [
    { yOff: 64, amp: 24, freq: 2, color: '#22d3ee', width: 3.2 },
    { yOff: 168, amp: 20, freq: 3, color: '#e879f9', width: 2.8 },
    { yOff: 278, amp: 26, freq: 2, color: '#fbbf24', width: 2.6 },
    { yOff: 392, amp: 22, freq: 3, color: '#38bdf8', width: 3.0 },
    { yOff: 472, amp: 16, freq: 4, color: '#f472b6', width: 2.2 },
  ];

  for (const v of veinSpecs) {
    const drawVein = (ctx: CanvasRenderingContext2D, stroke: string, width: number, alpha: number) => {
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 8) {
        const y =
          v.yOff +
          Math.sin((x / size) * Math.PI * 2 * v.freq) * v.amp +
          Math.cos((x / size) * Math.PI * 4 + v.yOff * 0.02) * 8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    drawVein(aCtx, v.color, v.width, 0.92);
    drawVein(aCtx, '#ffffff', v.width * 0.35, 0.75);
    drawVein(eCtx, v.color, v.width * 1.35, 0.95);
    drawVein(eCtx, '#ffffff', v.width * 0.45, 0.85);
    drawVein(rCtx, '#0a0a0a', v.width * 1.4, 1);
  }

  // 4. Cosmic Starlight Micro-Nodes & Diamond Pips
  for (let s = 0; s < 110; s++) {
    const sx = (s * 97 + 19) % size;
    const sy = (s * 149 + 53) % size;
    const r = s % 7 === 0 ? 2.4 : 1.1;
    const col = s % 3 === 0 ? '#fde047' : s % 2 === 0 ? '#67e8f9' : '#f0abfc';
    aCtx.fillStyle = col;
    aCtx.globalAlpha = s % 5 === 0 ? 0.95 : 0.6;
    aCtx.beginPath();
    aCtx.arc(sx, sy, r, 0, Math.PI * 2);
    aCtx.fill();

    if (s % 3 === 0) {
      eCtx.fillStyle = col;
      eCtx.globalAlpha = 0.9;
      eCtx.beginPath();
      eCtx.arc(sx, sy, r * 1.15, 0, Math.PI * 2);
      eCtx.fill();
    }
  }
  aCtx.globalAlpha = 1;
  eCtx.globalAlpha = 1;

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.anisotropy = 8;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 8;

  return { albedoMap, emissiveMap, roughnessMap };
}

function paintDevilCamoTextures(): {
  albedoMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const eCtx = emissiveCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // 1. Charred Volcanic Basalt & Deep Crimson Lacquer Base
  const baseGrad = aCtx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#070305');
  baseGrad.addColorStop(0.35, '#2b060a');
  baseGrad.addColorStop(0.7, '#160407');
  baseGrad.addColorStop(1, '#090305');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#6c6c6c';
  rCtx.fillRect(0, 0, size, size);

  // Diagonal Demonic Armor Scale Hatching
  aCtx.strokeStyle = '#3f0c12';
  aCtx.lineWidth = 2;
  aCtx.globalAlpha = 0.5;
  for (let i = -size; i < size * 2; i += 18) {
    aCtx.beginPath();
    aCtx.moveTo(i, 0);
    aCtx.lineTo(i + size, size);
    aCtx.stroke();
    aCtx.beginPath();
    aCtx.moveTo(i + size, 0);
    aCtx.lineTo(i, size);
    aCtx.stroke();
  }
  aCtx.globalAlpha = 1;

  // 2. Jagged Obsidian & Blood-Crimson Armor Scales with Molten Magma Seams
  const armorColors = ['#450a0a', '#18090c', '#7f1d1d', '#24080d', '#5c0c14'];
  const seamColors = ['#ef4444', '#f97316', '#fbbf24', '#dc2626'];

  for (let i = 0; i < 40; i++) {
    const cx = (i * 139 + 29) % size;
    const cy = (i * 181 + 61) % size;
    const radius = 24 + (i % 5) * 14;
    const sides = 3 + (i % 3);
    const rot = (i * 0.87) % (Math.PI * 2);
    const fillHex = armorColors[i % armorColors.length];
    const rimHex = seamColors[i % seamColors.length];
    const isGlossPlate = i % 2 === 0;

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -90 || px > size + 90 || py < -90 || py > size + 90) continue;

        const pts: Array<[number, number]> = [];
        for (let s = 0; s < sides; s++) {
          const ang = rot + (s / sides) * Math.PI * 2;
          const rMod = radius * (0.68 + ((i + s * 5) % 4) * 0.16);
          pts.push([px + Math.cos(ang) * rMod, py + Math.sin(ang) * rMod]);
        }

        const tracePoly = (ctx: CanvasRenderingContext2D) => {
          ctx.beginPath();
          pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
          ctx.closePath();
        };

        aCtx.save();
        tracePoly(aCtx);
        const plateGrad = aCtx.createLinearGradient(px - radius, py - radius, px + radius, py + radius);
        plateGrad.addColorStop(0, fillHex);
        plateGrad.addColorStop(0.55, '#190507');
        plateGrad.addColorStop(1, '#090305');
        aCtx.fillStyle = plateGrad;
        aCtx.globalAlpha = 0.88;
        aCtx.fill();
        aCtx.strokeStyle = rimHex;
        aCtx.lineWidth = 1.9;
        aCtx.globalAlpha = 0.78;
        aCtx.stroke();
        aCtx.restore();

        rCtx.save();
        tracePoly(rCtx);
        rCtx.fillStyle = isGlossPlate ? '#181818' : '#3a3a3a';
        rCtx.fill();
        rCtx.strokeStyle = '#0b0b0b';
        rCtx.lineWidth = 2.2;
        rCtx.stroke();
        rCtx.restore();

        if (i % 2 === 0) {
          eCtx.save();
          tracePoly(eCtx);
          eCtx.strokeStyle = rimHex;
          eCtx.lineWidth = i % 4 === 0 ? 2.8 : 1.6;
          eCtx.globalAlpha = i % 4 === 0 ? 0.96 : 0.72;
          eCtx.stroke();
          eCtx.restore();
        }
      }
    }
  }

  // 3. Jagged Molten Hellfire Veins & Claw-Slash Magma Cracks
  const crackSpecs = [
    { yOff: 72, amp: 28, freq: 2, color: '#ef4444', width: 3.4 },
    { yOff: 176, amp: 24, freq: 3, color: '#f97316', width: 3.0 },
    { yOff: 286, amp: 30, freq: 2, color: '#fbbf24', width: 2.6 },
    { yOff: 396, amp: 22, freq: 3, color: '#dc2626', width: 3.2 },
    { yOff: 468, amp: 18, freq: 4, color: '#fb923c', width: 2.4 },
  ];

  for (const v of crackSpecs) {
    const drawCrack = (ctx: CanvasRenderingContext2D, stroke: string, width: number, alpha: number) => {
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const jag = ((x / 16 + Math.round(v.yOff)) % 2 === 0 ? 1 : -1) * 7;
        const y =
          v.yOff +
          Math.sin((x / size) * Math.PI * 2 * v.freq) * v.amp +
          jag;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    drawCrack(aCtx, v.color, v.width, 0.94);
    drawCrack(aCtx, '#fef08a', v.width * 0.34, 0.8);
    drawCrack(eCtx, v.color, v.width * 1.4, 0.96);
    drawCrack(eCtx, '#fef08a', v.width * 0.48, 0.88);
    drawCrack(rCtx, '#0a0a0a', v.width * 1.4, 1);
  }

  // 4. Demonic Horned Sigil Chevrons & Rising Hellfire Embers
  for (let r = 0; r < 14; r++) {
    const rx = ((r * 131 + 48) % (size - 64)) + 32;
    const ry = ((r * 173 + 52) % (size - 64)) + 32;
    const drawRune = (ctx: CanvasRenderingContext2D, col: string, lw: number) => {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(rx - 14, ry - 12);
      ctx.lineTo(rx - 5, ry + 2);
      ctx.lineTo(rx, ry + 13);
      ctx.lineTo(rx + 5, ry + 2);
      ctx.lineTo(rx + 14, ry - 12);
      ctx.stroke();
      ctx.restore();
    };
    drawRune(aCtx, '#fbbf24', 2.2);
    drawRune(eCtx, '#f97316', 2.8);
  }

  for (let s = 0; s < 120; s++) {
    const sx = (s * 89 + 23) % size;
    const sy = (s * 157 + 41) % size;
    const rad = s % 6 === 0 ? 2.6 : 1.2;
    const col = s % 3 === 0 ? '#fde047' : s % 2 === 0 ? '#f97316' : '#ef4444';
    aCtx.fillStyle = col;
    aCtx.globalAlpha = s % 4 === 0 ? 0.95 : 0.65;
    aCtx.beginPath();
    aCtx.arc(sx, sy, rad, 0, Math.PI * 2);
    aCtx.fill();

    if (s % 2 === 0) {
      eCtx.fillStyle = col;
      eCtx.globalAlpha = 0.92;
      eCtx.beginPath();
      eCtx.arc(sx, sy, rad * 1.2, 0, Math.PI * 2);
      eCtx.fill();
    }
  }
  aCtx.globalAlpha = 1;
  eCtx.globalAlpha = 1;

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.anisotropy = 8;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 8;

  return { albedoMap, emissiveMap, roughnessMap };
}

function paintWaterCamoTextures(): {
  albedoMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const eCtx = emissiveCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // 1. Deep Abyssal Sapphire & Marine Current Base
  const baseGrad = aCtx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#020917');
  baseGrad.addColorStop(0.35, '#082f49');
  baseGrad.addColorStop(0.7, '#0c4a6e');
  baseGrad.addColorStop(1, '#031124');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // Glossy wet clearcoat base roughness
  rCtx.fillStyle = '#242424';
  rCtx.fillRect(0, 0, size, size);

  // 2. Flowing Caustic Hex / Ripple Mesh
  const causticPalette = ['#06b6d4', '#22d3ee', '#38bdf8', '#67e8f9', '#0ea5e9'];
  for (let i = 0; i < 42; i++) {
    const cx = (i * 127 + 41) % size;
    const cy = (i * 173 + 23) % size;
    const rad = 22 + (i % 5) * 14;
    const rim = causticPalette[i % causticPalette.length];

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -80 || px > size + 80 || py < -80 || py > size + 80) continue;

        aCtx.save();
        aCtx.strokeStyle = rim;
        aCtx.lineWidth = 2.0;
        aCtx.globalAlpha = 0.45;
        aCtx.beginPath();
        aCtx.ellipse(px, py, rad * 1.25, rad * 0.72, (i * 0.4) % Math.PI, 0, Math.PI * 2);
        aCtx.stroke();
        aCtx.restore();

        if (i % 2 === 0) {
          eCtx.save();
          eCtx.strokeStyle = rim;
          eCtx.lineWidth = 2.2;
          eCtx.globalAlpha = 0.72;
          eCtx.beginPath();
          eCtx.ellipse(px, py, rad * 1.25, rad * 0.72, (i * 0.4) % Math.PI, 0, Math.PI * 2);
          eCtx.stroke();
          eCtx.restore();
        }
      }
    }
  }

  // 3. Swirling Bioluminescent Tidal Ribbons
  const waveSpecs = [
    { yOff: 64, amp: 24, freq: 2, color: '#22d3ee', width: 3.4 },
    { yOff: 162, amp: 20, freq: 3, color: '#06b6d4', width: 3.0 },
    { yOff: 274, amp: 28, freq: 2, color: '#67e8f9', width: 2.8 },
    { yOff: 382, amp: 22, freq: 3, color: '#38bdf8', width: 3.2 },
    { yOff: 462, amp: 16, freq: 4, color: '#a5f3fc', width: 2.2 },
  ];

  for (const wv of waveSpecs) {
    const drawWave = (ctx: CanvasRenderingContext2D, stroke: string, width: number, alpha: number) => {
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 8) {
        const y =
          wv.yOff +
          Math.sin((x / size) * Math.PI * 2 * wv.freq) * wv.amp +
          Math.cos((x / size) * Math.PI * 4 + wv.yOff * 0.02) * 7;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    drawWave(aCtx, wv.color, wv.width, 0.88);
    drawWave(aCtx, '#e0f2fe', wv.width * 0.36, 0.78);
    drawWave(eCtx, wv.color, wv.width * 1.35, 0.94);
    drawWave(eCtx, '#ffffff', wv.width * 0.42, 0.82);
    drawWave(rCtx, '#0b0b0b', wv.width * 1.4, 1);
  }

  // 4. Pressurized Micro-Bubbles & Seafoam Shimmer
  for (let b = 0; b < 110; b++) {
    const bx = (b * 89 + 29) % size;
    const by = (b * 151 + 47) % size;
    const rad = b % 6 === 0 ? 2.8 : 1.3;
    const col = b % 3 === 0 ? '#e0f2fe' : b % 2 === 0 ? '#67e8f9' : '#22d3ee';
    aCtx.fillStyle = col;
    aCtx.globalAlpha = b % 4 === 0 ? 0.92 : 0.58;
    aCtx.beginPath();
    aCtx.arc(bx, by, rad, 0, Math.PI * 2);
    aCtx.fill();

    if (b % 2 === 0) {
      eCtx.fillStyle = col;
      eCtx.globalAlpha = 0.86;
      eCtx.beginPath();
      eCtx.arc(bx, by, rad * 1.15, 0, Math.PI * 2);
      eCtx.fill();
    }
  }
  aCtx.globalAlpha = 1;
  eCtx.globalAlpha = 1;

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.anisotropy = 8;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 8;

  return { albedoMap, emissiveMap, roughnessMap };
}

export function buildWeaponMesh(weaponId: WeaponId, skinId: SkinId = 'signature'): BuiltWeaponMesh {
  const spec = WEAPONS[weaponId];
  const skinSpec = SKINS[skinId];
  const isSignature = skinId === 'signature';
  const isSingularity = skinId === 'singularity_prism';
  const isDevil = skinId === 'infernal_devil';
  const isWater = skinId === 'abyssal_tide';

  const primaryHex = isSignature ? spec.skinPalette.primary : skinSpec.primaryHex;
  const secondaryHex = isSignature ? spec.skinPalette.secondary : skinSpec.secondaryHex;
  const accentHex = isSignature ? spec.skinPalette.accent : skinSpec.accentHex;
  const pattern = isSignature ? spec.skinPalette.pattern : skinSpec.pattern;

  const disposables: Array<{ dispose: () => void }> = [];
  const singularityMaps = isSingularity ? paintSingularityCamoTextures() : null;
  const devilMaps = isDevil ? paintDevilCamoTextures() : null;
  const waterMaps = isWater ? paintWaterCamoTextures() : null;
  const customMaps = singularityMaps ?? devilMaps ?? waterMaps;
  const skinTex = customMaps
    ? customMaps.albedoMap
    : paintWeaponSkinTexture(primaryHex, secondaryHex, accentHex, pattern);

  if (customMaps) {
    disposables.push(customMaps.albedoMap, customMaps.emissiveMap, customMaps.roughnessMap);
  } else {
    disposables.push(skinTex);
  }

  const isIridescent =
    weaponId === 'prism_sniper' ||
    weaponId === 'hellfire_shotgun' ||
    weaponId === 'abyssal_rifle' ||
    isSingularity ||
    isDevil ||
    isWater ||
    (!isSignature && !!skinSpec.iridescent);

  const matSkinHull = new THREE.MeshPhysicalMaterial({
    map: skinTex,
    emissive: isSingularity
      ? new THREE.Color(0xc084fc)
      : isDevil
        ? new THREE.Color(0xef4444)
        : isWater
          ? new THREE.Color(0x06b6d4)
          : new THREE.Color(0x000000),
    emissiveMap: customMaps?.emissiveMap ?? null,
    emissiveIntensity: customMaps ? 1.45 : 0,
    roughnessMap: customMaps?.roughnessMap ?? null,
    roughness: customMaps ? 0.85 : isSignature ? 0.24 : skinSpec.roughness,
    metalness: isSingularity ? 0.92 : isDevil ? 0.9 : isWater ? 0.88 : isSignature ? 0.8 : skinSpec.metalness,
    clearcoat: isIridescent || skinId === 'gold_prestige' ? 1.0 : 0.45,
    clearcoatRoughness: customMaps ? 0.05 : 0.1,
    iridescence: isIridescent ? 1.0 : 0,
    iridescenceIOR: isSingularity ? 1.92 : isDevil ? 1.84 : isWater ? 1.78 : 1.72,
    iridescenceThicknessRange: isSingularity
      ? [180, 760]
      : isDevil
        ? [200, 680]
        : [180, 620],
  });

  const matPolymer = new THREE.MeshStandardMaterial({
    color: isSingularity ? 0x090b14 : isDevil ? 0x120608 : isWater ? 0x041220 : 0x0f172a,
    roughness: customMaps ? 0.56 : 0.72,
    metalness: customMaps ? 0.34 : 0.16,
  });

  const matSteel = new THREE.MeshStandardMaterial({
    color:
      skinId === 'gold_prestige'
        ? 0xfacc15
        : isSingularity
          ? 0x1e293b
          : isDevil
            ? 0x2a1414
            : isWater
              ? 0x0e3a5c
              : 0x94a3b8,
    roughness: customMaps ? 0.14 : 0.2,
    metalness: customMaps ? 0.96 : 0.94,
  });

  const accentColorNum = new THREE.Color(accentHex).getHex();
  const matAccentGlow = new THREE.MeshStandardMaterial({
    color: accentColorNum,
    emissive: accentColorNum,
    emissiveIntensity:
      weaponId === 'prism_sniper' ||
      weaponId === 'hellfire_shotgun' ||
      weaponId === 'abyssal_rifle' ||
      customMaps
        ? 2.3
        : 1.7,
    roughness: 0.18,
    metalness: 0.3,
  });

  const matOpticGlass = new THREE.MeshPhysicalMaterial({
    color: accentColorNum,
    emissive: accentColorNum,
    emissiveIntensity: 0.72,
    roughness: 0.05,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });

  disposables.push(matSkinHull, matPolymer, matSteel, matAccentGlow, matOpticGlass);

  const group = new THREE.Group();
  const addPart = (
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
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    group.add(m);
    return m;
  };

  let muzzleZ = -0.52;
  let muzzleY = 0.045;
  let animateFn:
    | ((
        elapsed: number,
        inspectAmount?: number,
        reloadProgress?: number,
        fireKick?: number
      ) => void)
    | undefined;

  if (weaponId === 'prism_sniper') {
    // =====================================================================
    // ADMIN ONE-SHOT HYPERPRISM X1: OPEN-FRAME EXTERIOR + GLOWING INTERIOR
    // =====================================================================
    const matCopperCoil = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.75,
      roughness: 0.18,
      metalness: 0.96,
    });
    const matGlassLens = new THREE.MeshPhysicalMaterial({
      color: 0x67e8f9,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.3,
      roughness: 0.05,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
    });
    const matInnerBeam = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe879f9,
      emissiveIntensity: 2.8,
      roughness: 0.1,
    });
    disposables.push(matCopperCoil, matGlassLens, matInnerBeam);

    // --- INTERIOR CORE & ACCELERATOR ASSEMBLY (Visible via cutaways & opens on inspect) ---
    // Inner structural spine & breech housing
    addPart(new THREE.BoxGeometry(0.034, 0.068, 0.6), matPolymer, 0, -0.004, 0.04);
    // Glowing central plasma conduit running through receiver & barrel trench
    addPart(new THREE.CylinderGeometry(0.011, 0.011, 0.92, 12), matInnerBeam, 0, 0.032, -0.32, Math.PI / 2);
    // Twin side internal energy fuel rails
    addPart(new THREE.CylinderGeometry(0.0055, 0.0055, 0.56, 8), matAccentGlow, -0.02, 0.005, -0.08, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.0055, 0.0055, 0.56, 8), matAccentGlow, 0.02, 0.005, -0.08, Math.PI / 2);

    // 5 Internal Electromagnetic Accelerator Coils along barrel interior
    const innerCoils: THREE.Mesh[] = [];
    for (let ci = 0; ci < 5; ci++) {
      const coil = addPart(
        new THREE.TorusGeometry(0.024, 0.0055, 8, 18),
        matCopperCoil,
        0,
        0.032,
        -0.25 - ci * 0.11
      );
      innerCoils.push(coil);
    }

    // Reciprocating Interior Plasma Bolt Carrier (slides open during inspect)
    const boltCarrier = new THREE.Group();
    boltCarrier.position.set(0, 0.022, -0.02);
    group.add(boltCarrier);
    const boltBody = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.16), matSteel);
    const boltGlow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.11), matInnerBeam);
    disposables.push(boltBody.geometry, boltGlow.geometry);
    boltCarrier.add(boltBody, boltGlow);

    // Suspended 3-Axis Interior Hyperprism Reactor Core inside open chamber
    const prismCore = addPart(new THREE.OctahedronGeometry(0.034, 0), matInnerBeam, 0, 0.034, -0.15);
    const innerGimbalA = addPart(new THREE.TorusGeometry(0.044, 0.004, 8, 20), matCopperCoil, 0, 0.034, -0.15);
    const innerGimbalB = addPart(new THREE.TorusGeometry(0.038, 0.0035, 8, 20), matAccentGlow, 0, 0.034, -0.15, Math.PI / 2);

    // Crystal Power Magazine (slides slightly down on inspect to show glowing energy cell)
    const magGroup = new THREE.Group();
    magGroup.position.set(0, -0.085, -0.05);
    group.add(magGroup);
    const magFrame = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.095, 0.095), matPolymer);
    const magCrystal = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.078, 0.072), matInnerBeam);
    disposables.push(magFrame.geometry, magCrystal.geometry);
    magFrame.position.y = 0.01;
    magCrystal.position.y = -0.015;
    magGroup.add(magFrame, magCrystal);

    // --- EXTERIOR ARMORED SHELL & MOVABLE INSPECT COWLS ---
    // Skeletonized Stock, Cheek Riser & Ergonomic Grip
    addPart(new THREE.BoxGeometry(0.054, 0.034, 0.28), matSkinHull, 0, 0.012, 0.38);
    addPart(new THREE.BoxGeometry(0.044, 0.028, 0.22), matSteel, 0, -0.05, 0.36, 0.16);
    addPart(new THREE.BoxGeometry(0.058, 0.075, 0.04), matPolymer, 0, -0.02, 0.5);
    addPart(new THREE.BoxGeometry(0.042, 0.15, 0.072), matPolymer, 0, -0.09, 0.17, -0.24);
    addPart(new THREE.BoxGeometry(0.068, 0.05, 0.2), matSkinHull, 0, -0.022, 0.14);

    // Movable Left & Right Exterior Armor Cowls (open outward during inspect to reveal interior!)
    const cowlL = new THREE.Group();
    cowlL.position.set(-0.044, 0.012, 0.02);
    group.add(cowlL);
    const cowlLPlate = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.088, 0.54), matSkinHull);
    const cowlLTrim = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.016, 0.44), matAccentGlow);
    cowlLTrim.position.set(-0.003, 0.026, -0.02);
    disposables.push(cowlLPlate.geometry, cowlLTrim.geometry);
    cowlL.add(cowlLPlate, cowlLTrim);

    const cowlR = new THREE.Group();
    cowlR.position.set(0.044, 0.012, 0.02);
    group.add(cowlR);
    const cowlRPlate = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.088, 0.54), matSkinHull);
    const cowlRTrim = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.016, 0.44), matAccentGlow);
    cowlRTrim.position.set(0.003, 0.026, -0.02);
    disposables.push(cowlRPlate.geometry, cowlRTrim.geometry);
    cowlR.add(cowlRPlate, cowlRTrim);

    // Movable Top Vent Shroud + Optical Rail
    const topShroud = new THREE.Group();
    topShroud.position.set(0, 0.062, -0.04);
    group.add(topShroud);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.02, 0.46), matSteel);
    const topVent = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, 0.36), matAccentGlow);
    topVent.position.y = 0.012;
    disposables.push(topBar.geometry, topVent.geometry);
    topShroud.add(topBar, topVent);

    // Twin Split Magnetic Barrel Rails + Cooling Fins + Spiked Muzzle Prongs
    addPart(new THREE.BoxGeometry(0.02, 0.024, 0.64), matSkinHull, -0.03, 0.034, -0.44);
    addPart(new THREE.BoxGeometry(0.02, 0.024, 0.64), matSkinHull, 0.03, 0.034, -0.44);
    addPart(new THREE.BoxGeometry(0.014, 0.058, 0.1), matSteel, -0.03, 0.034, -0.75);
    addPart(new THREE.BoxGeometry(0.014, 0.058, 0.1), matSteel, 0.03, 0.034, -0.75);
    addPart(new THREE.BoxGeometry(0.012, 0.052, 0.24), matAccentGlow, -0.048, 0.018, -0.12, 0, 0, 0.36);
    addPart(new THREE.BoxGeometry(0.012, 0.052, 0.24), matAccentGlow, 0.048, 0.018, -0.12, 0, 0, -0.36);

    // Holographic Prism Scope with Glass Collimator Lenses & Cutaway Glow Ring
    addPart(new THREE.CylinderGeometry(0.024, 0.032, 0.28, 16), matSkinHull, 0, 0.118, -0.02, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 16), matGlassLens, 0, 0.118, 0.125, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.027, 0.027, 0.014, 16), matGlassLens, 0, 0.118, -0.165, Math.PI / 2);
    addPart(new THREE.TorusGeometry(0.031, 0.005, 8, 20), matAccentGlow, 0, 0.118, -0.02);

    // Orbital Counter-Rotating Gyroscopic Stabilizer Rings around Barrel
    const prismRingA = addPart(new THREE.TorusGeometry(0.052, 0.007, 8, 24), matAccentGlow, 0, 0.034, -0.44);
    const prismRingB = addPart(new THREE.TorusGeometry(0.06, 0.006, 8, 24), matSteel, 0, 0.034, -0.58);

    // Floating Orbiting Singularity Crystal Shards around Hyperprism Chamber
    const crystalShards: THREE.Mesh[] = [];
    for (let si = 0; si < 3; si++) {
      const shard = addPart(
        new THREE.OctahedronGeometry(0.013, 0),
        si === 0 ? matInnerBeam : matAccentGlow,
        0,
        0.034,
        -0.31
      );
      shard.scale.set(0.75, 1.55, 0.75);
      crystalShards.push(shard);
    }

    muzzleZ = -0.78;
    muzzleY = 0.034;

    animateFn = (elapsed: number, inspectAmount = 0, reloadProgress = 0, fireKick = 0) => {
      const rel = Math.max(0, Math.min(1, reloadProgress));
      const fk = Math.max(0, Math.min(1, fireKick));
      const relVent =
        rel > 0
          ? THREE.MathUtils.smoothstep(rel, 0.04, 0.24) *
            (1 - THREE.MathUtils.smoothstep(rel, 0.72, 0.96))
          : 0;
      const open = Math.max(Math.max(0, Math.min(1, inspectAmount)), relVent);
      const lockFlash = rel > 0.68 && rel < 0.92 ? Math.sin(((rel - 0.68) / 0.24) * Math.PI) : 0;

      const hue = (elapsed * (0.28 + open * 0.65 + relVent * 0.45 + fk * 0.5)) % 1;
      matAccentGlow.emissive.setHSL(hue, 0.92, 0.56 + lockFlash * 0.16 + fk * 0.18);
      matAccentGlow.color.setHSL((hue + 0.08) % 1, 0.9, 0.75);
      matInnerBeam.emissive.setHSL((hue + 0.35) % 1, 0.96, 0.62 + lockFlash * 0.18 + fk * 0.2);
      matInnerBeam.emissiveIntensity = 2.6 + open * 2.2 + lockFlash * 2.4 + fk * 3.0;

      if (devilMaps) {
        const heatPulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
        matSkinHull.emissive.setHSL(0.02 + heatPulse * 0.04, 0.96, 0.46 + heatPulse * 0.1);
        matSkinHull.emissiveIntensity = 1.35 + heatPulse * 0.3 + open * 0.9 + fk * 0.9;
        devilMaps.albedoMap.offset.x = (elapsed * (0.04 + open * 0.1)) % 1;
        devilMaps.albedoMap.offset.y = (elapsed * (0.02 + open * 0.06)) % 1;
        devilMaps.emissiveMap.offset.x = (elapsed * (0.09 + open * 0.2)) % 1;
        devilMaps.emissiveMap.offset.y = (-elapsed * (0.045 + open * 0.1)) % 1;
        devilMaps.roughnessMap.offset.copy(devilMaps.albedoMap.offset);
      } else if (singularityMaps) {
        matSkinHull.emissive.setHSL((hue + 0.14) % 1, 0.95, 0.58);
        matSkinHull.emissiveIntensity = 1.35 + Math.sin(elapsed * 4.2) * 0.25 + open * 0.9 + fk * 0.9;
        singularityMaps.albedoMap.offset.x = (elapsed * (0.045 + open * 0.12)) % 1;
        singularityMaps.albedoMap.offset.y = (elapsed * (0.025 + open * 0.07)) % 1;
        singularityMaps.emissiveMap.offset.x = (elapsed * (0.09 + open * 0.2)) % 1;
        singularityMaps.emissiveMap.offset.y = (-elapsed * (0.045 + open * 0.1)) % 1;
        singularityMaps.roughnessMap.offset.copy(singularityMaps.albedoMap.offset);
      } else {
        skinTex.offset.x = (elapsed * (0.08 + open * 0.18)) % 1;
        skinTex.offset.y = (elapsed * (0.04 + open * 0.1)) % 1;
      }

      // Exterior cowls slide & angle open cleanly during inspect, reload, or heavy firing vent!
      const ventOpen = Math.max(open, fk * 0.45);
      cowlL.position.x = -0.044 - ventOpen * 0.062;
      cowlL.rotation.z = ventOpen * 0.42;
      cowlR.position.x = 0.044 + ventOpen * 0.062;
      cowlR.rotation.z = -ventOpen * 0.42;
      topShroud.position.y = 0.062 + ventOpen * 0.045;

      if (rel > 0) {
        if (rel < 0.38) {
          const ej = THREE.MathUtils.smoothstep(rel, 0.04, 0.36);
          magGroup.position.set(0, -0.085 - ej * 0.175, -0.05 + ej * 0.03);
          magGroup.rotation.set(ej * 0.48, 0, ej * 0.16);
        } else if (rel < 0.72) {
          const ins = THREE.MathUtils.smoothstep(rel, 0.4, 0.7);
          magGroup.position.set(0, THREE.MathUtils.lerp(-0.26, -0.085, ins), -0.05);
          magGroup.rotation.set((1 - ins) * 0.32, 0, 0);
        } else {
          magGroup.position.set(0, -0.085 + lockFlash * 0.012, -0.05);
          magGroup.rotation.set(0, 0, 0);
        }
        const rack = rel > 0.74 && rel < 0.98 ? Math.sin(((rel - 0.74) / 0.24) * Math.PI) : 0;
        boltCarrier.position.z = -0.02 + rack * 0.15;
      } else {
        magGroup.position.set(0, -0.085 - open * 0.038, -0.05);
        magGroup.rotation.set(0, 0, 0);
        boltCarrier.position.z = -0.02 + Math.max(Math.sin(open * Math.PI) * 0.11, fk * 0.13);
      }

      // Interior core, coils, and gimbal spin faster during inspect, reload, or firing!
      const spinMult = 1 + open * 3.4 + relVent * 3.2 + fk * 4.0;
      prismCore.rotation.y = elapsed * 2.8 * spinMult;
      prismCore.rotation.x = elapsed * 1.7 * spinMult;
      prismCore.position.y = 0.034 + Math.sin(elapsed * 4.5) * 0.007 + open * 0.024;
      prismCore.scale.setScalar(1 + lockFlash * 0.38 + fk * 0.34);

      innerGimbalA.rotation.x = elapsed * 3.2 * spinMult;
      innerGimbalA.rotation.y = elapsed * 2.1 * spinMult;
      innerGimbalB.rotation.z = -elapsed * 3.8 * spinMult;

      for (let i = 0; i < innerCoils.length; i++) {
        innerCoils[i].rotation.z = elapsed * (i % 2 === 0 ? 2.4 : -2.4) * spinMult;
        const s = 1 + open * 0.18 * Math.sin(elapsed * 9 - i * 0.8) + lockFlash * 0.16 + fk * 0.18;
        innerCoils[i].scale.setScalar(s);
      }

      for (let si = 0; si < crystalShards.length; si++) {
        const orbitAng =
          elapsed * (2.2 + open * 2.6 + relVent * 2.8) +
          (si * Math.PI * 2) / crystalShards.length;
        const orbitR = 0.056 + open * 0.04 - lockFlash * 0.02 + fk * 0.025;
        const shard = crystalShards[si];
        shard.position.set(
          Math.cos(orbitAng) * orbitR,
          0.034 + Math.sin(orbitAng) * orbitR,
          -0.31 + Math.sin(elapsed * 3.5 + si) * 0.028
        );
        shard.rotation.y = elapsed * 3.6 + si;
        shard.rotation.x = elapsed * 2.2;
      }

      prismRingA.rotation.z = elapsed * 2.4 * spinMult;
      prismRingA.rotation.x = Math.sin(elapsed * 1.8) * (0.32 + open * 0.25);
      prismRingB.rotation.z = -elapsed * 3.1 * spinMult;
      prismRingB.rotation.y = Math.cos(elapsed * 1.6) * (0.28 + open * 0.25);
    };
  } else if (weaponId === 'hellfire_shotgun') {
    // =====================================================================
    // ADMIN ONE-SHOT HELLFIRE REAPER X: VOLCANIC LAVA INSPECT & DEVIL HORNS
    // =====================================================================
    const matInfernalBrass = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.72,
      roughness: 0.16,
      metalness: 0.96,
    });
    const matObsidianHorn = new THREE.MeshPhysicalMaterial({
      color: 0x160406,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.6,
      roughness: 0.14,
      metalness: 0.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const matBrimstoneCore = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xff3b1d,
      emissiveIntensity: 3.1,
      roughness: 0.08,
    });
    const matMoltenLava = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xff5a1f,
      emissiveIntensity: 3.6,
      roughness: 0.06,
    });
    const matVolcanicCrust = new THREE.MeshStandardMaterial({
      color: 0x1c0506,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.95,
      roughness: 0.42,
      metalness: 0.35,
    });
    const matPrestigeLens = new THREE.MeshPhysicalMaterial({
      color: 0xfca5a5,
      emissive: 0xef4444,
      emissiveIntensity: 1.5,
      roughness: 0.04,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.85,
    });
    disposables.push(
      matInfernalBrass,
      matObsidianHorn,
      matBrimstoneCore,
      matMoltenLava,
      matVolcanicCrust,
      matPrestigeLens
    );

    // --- INTERIOR VOLCANIC FURNACE, MAGMA CHANNELS & ROTATING LAVA DRUM (Compact Sawed-Off Hellfire Chassis) ---
    addPart(new THREE.BoxGeometry(0.042, 0.074, 0.43), matPolymer, 0, -0.002, 0.03);
    // Twin molten magma plasma fuel conduits inside compact barrel trench
    addPart(new THREE.CylinderGeometry(0.01, 0.01, 0.54, 10), matMoltenLava, 0, 0.046, -0.2, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.008, 0.008, 0.52, 10), matBrimstoneCore, 0, 0.008, -0.19, Math.PI / 2);

    // Blazing Molten Lava Channels lining the inside of the hull (revealed when cowls blast open!)
    const magmaChannelL = addPart(new THREE.BoxGeometry(0.014, 0.026, 0.34), matMoltenLava, -0.024, 0.018, -0.04);
    const magmaChannelR = addPart(new THREE.BoxGeometry(0.014, 0.026, 0.34), matMoltenLava, 0.024, 0.018, -0.04);
    const magmaBed = addPart(new THREE.BoxGeometry(0.056, 0.012, 0.26), matMoltenLava, 0, 0.052, -0.06);

    // 4 Hellfire Accelerator Coils around compact twin barrels
    const hellCoils: THREE.Mesh[] = [];
    for (let ci = 0; ci < 4; ci++) {
      const coil = addPart(
        new THREE.TorusGeometry(0.032, 0.0065, 8, 18),
        ci % 2 === 0 ? matInfernalBrass : matMoltenLava,
        0,
        0.028,
        -0.19 - ci * 0.082
      );
      hellCoils.push(coil);
    }

    // Reciprocating Demonic Bolt Carrier (slides back on inspect & every shot, glowing molten underneath)
    const boltCarrier = new THREE.Group();
    boltCarrier.position.set(0, 0.026, -0.01);
    group.add(boltCarrier);
    const boltBody = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.032, 0.14), matVolcanicCrust);
    const boltGlow = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.016, 0.11), matMoltenLava);
    disposables.push(boltBody.geometry, boltGlow.geometry);
    boltCarrier.add(boltBody, boltGlow);

    // Erupting Volcanic Furnace Core + 4 Blooming Obsidian Crust Petals + Counter-Rotating Rings
    const furnaceGroup = new THREE.Group();
    furnaceGroup.position.set(0, 0.032, -0.12);
    group.add(furnaceGroup);
    const furnaceCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 1), matMoltenLava);
    disposables.push(furnaceCore.geometry);
    furnaceGroup.add(furnaceCore);

    const crustPetals: THREE.Mesh[] = [];
    const petalGeo = new THREE.ConeGeometry(0.016, 0.055, 5);
    disposables.push(petalGeo);
    for (let pi = 0; pi < 4; pi++) {
      const petal = new THREE.Mesh(petalGeo, matVolcanicCrust);
      furnaceGroup.add(petal);
      crustPetals.push(petal);
    }

    const cageRingA = addPart(new THREE.TorusGeometry(0.052, 0.005, 8, 22), matInfernalBrass, 0, 0.032, -0.12);
    const cageRingB = addPart(new THREE.TorusGeometry(0.044, 0.0045, 8, 22), matMoltenLava, 0, 0.032, -0.12, Math.PI / 2);
    const lavaVortexRing = addPart(new THREE.TorusGeometry(0.088, 0.0055, 8, 28), matMoltenLava, 0, 0.038, -0.12, Math.PI / 2);
    lavaVortexRing.scale.setScalar(0.001);

    // Rotating 6-Shell Infernal Molten Drum Magazine (drops down & erupts during inspect!)
    const drumGroup = new THREE.Group();
    drumGroup.position.set(0, -0.068, -0.05);
    group.add(drumGroup);
    const drumHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.066, 0.066, 0.088, 16),
      matVolcanicCrust
    );
    drumHub.rotation.x = Math.PI / 2;
    const drumBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.071, 0.071, 0.02, 16),
      matInfernalBrass
    );
    drumBand.rotation.x = Math.PI / 2;
    const drumLavaCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.096, 12),
      matMoltenLava
    );
    drumLavaCore.rotation.x = Math.PI / 2;
    disposables.push(drumHub.geometry, drumBand.geometry, drumLavaCore.geometry);
    drumGroup.add(drumHub, drumBand, drumLavaCore);

    const shellGeo = new THREE.CylinderGeometry(0.0125, 0.0125, 0.084, 10);
    disposables.push(shellGeo);
    for (let sh = 0; sh < 6; sh++) {
      const ang = (sh / 6) * Math.PI * 2;
      const shell = new THREE.Mesh(shellGeo, sh % 2 === 0 ? matMoltenLava : matBrimstoneCore);
      shell.rotation.x = Math.PI / 2;
      shell.position.set(Math.cos(ang) * 0.044, Math.sin(ang) * 0.044, 0);
      drumGroup.add(shell);
    }

    // --- EXTERIOR DEVIL CHASSIS (COMPACT SAWED-OFF LENGTH), CURVED HORNS & MOVABLE LAVA INSPECT COWLS ---
    addPart(new THREE.BoxGeometry(0.064, 0.038, 0.21), matSkinHull, 0, 0.01, 0.29);
    addPart(new THREE.BoxGeometry(0.048, 0.03, 0.17), matSteel, 0, -0.046, 0.27, 0.15);
    addPart(new THREE.BoxGeometry(0.066, 0.082, 0.042), matObsidianHorn, 0, -0.018, 0.39);
    addPart(new THREE.BoxGeometry(0.046, 0.145, 0.072), matPolymer, 0, -0.09, 0.15, -0.24);
    addPart(new THREE.BoxGeometry(0.076, 0.054, 0.16), matSkinHull, 0, -0.02, 0.11);

    // Swept Rear Stock Devil Spurs
    addPart(new THREE.ConeGeometry(0.018, 0.11, 8), matObsidianHorn, -0.024, 0.056, 0.35, -1.05, 0, 0.22);
    addPart(new THREE.ConeGeometry(0.018, 0.11, 8), matObsidianHorn, 0.024, 0.056, 0.35, -1.05, 0, -0.22);

    // Movable Left & Right Ribbed Devil Armor Cowls (blast outward during lava inspect!)
    const cowlL = new THREE.Group();
    cowlL.position.set(-0.05, 0.014, 0.0);
    group.add(cowlL);
    const cowlLPlate = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.096, 0.38), matSkinHull);
    const cowlLRib = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.022, 0.32), matMoltenLava);
    cowlLRib.position.set(-0.003, 0.024, -0.02);
    const cowlLHorn = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.13, 8), matObsidianHorn);
    cowlLHorn.position.set(-0.016, 0.048, 0.1);
    cowlLHorn.rotation.set(-0.85, 0, 0.48);
    disposables.push(cowlLPlate.geometry, cowlLRib.geometry, cowlLHorn.geometry);
    cowlL.add(cowlLPlate, cowlLRib, cowlLHorn);

    const cowlR = new THREE.Group();
    cowlR.position.set(0.05, 0.014, 0.0);
    group.add(cowlR);
    const cowlRPlate = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.096, 0.38), matSkinHull);
    const cowlRRib = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.022, 0.32), matMoltenLava);
    cowlRRib.position.set(0.003, 0.024, -0.02);
    const cowlRHorn = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.13, 8), matObsidianHorn);
    cowlRHorn.position.set(0.016, 0.048, 0.1);
    cowlRHorn.rotation.set(-0.85, 0, -0.48);
    disposables.push(cowlRPlate.geometry, cowlRRib.geometry, cowlRHorn.geometry);
    cowlR.add(cowlRPlate, cowlRRib, cowlRHorn);

    // Movable Top Spine Shroud + Crown Devil Horns + Integrated Prestige Scope
    const topShroud = new THREE.Group();
    topShroud.position.set(0, 0.068, -0.03);
    group.add(topShroud);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.022, 0.35), matSteel);
    const topVent = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.016, 0.28), matMoltenLava);
    topVent.position.y = 0.012;
    const crownHornL = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.14, 8), matObsidianHorn);
    crownHornL.position.set(-0.036, 0.044, 0.08);
    crownHornL.rotation.set(-0.92, 0, 0.36);
    const crownHornR = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.14, 8), matObsidianHorn);
    crownHornR.position.set(0.036, 0.044, 0.08);
    crownHornR.rotation.set(-0.92, 0, -0.36);

    // Prestige Optical Scope mounted on Top Shroud (24K brass + obsidian + ruby lens)
    const scopeBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.032, 0.21, 16),
      matObsidianHorn
    );
    scopeBody.rotation.x = Math.PI / 2;
    scopeBody.position.set(0, 0.056, 0.01);
    const scopeGoldBell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.03, 0.048, 16),
      matInfernalBrass
    );
    scopeGoldBell.rotation.x = Math.PI / 2;
    scopeGoldBell.position.set(0, 0.056, -0.095);
    const scopeRearGold = new THREE.Mesh(
      new THREE.CylinderGeometry(0.027, 0.027, 0.032, 16),
      matInfernalBrass
    );
    scopeRearGold.rotation.x = Math.PI / 2;
    scopeRearGold.position.set(0, 0.056, 0.11);
    const scopeLensF = new THREE.Mesh(
      new THREE.CylinderGeometry(0.029, 0.029, 0.012, 16),
      matPrestigeLens
    );
    scopeLensF.rotation.x = Math.PI / 2;
    scopeLensF.position.set(0, 0.056, -0.12);
    const scopeLensR = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.012, 16),
      matPrestigeLens
    );
    scopeLensR.rotation.x = Math.PI / 2;
    scopeLensR.position.set(0, 0.056, 0.125);
    const scopeTurret = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.02, 12),
      matInfernalBrass
    );
    scopeTurret.position.set(0, 0.086, 0.01);

    disposables.push(
      topBar.geometry,
      topVent.geometry,
      crownHornL.geometry,
      crownHornR.geometry,
      scopeBody.geometry,
      scopeGoldBell.geometry,
      scopeRearGold.geometry,
      scopeLensF.geometry,
      scopeLensR.geometry,
      scopeTurret.geometry
    );
    topShroud.add(
      topBar,
      topVent,
      crownHornL,
      crownHornR,
      scopeBody,
      scopeGoldBell,
      scopeRearGold,
      scopeLensF,
      scopeLensR,
      scopeTurret
    );

    // Compact Heavy Over-Under Twin Shotgun Barrels + Articulated Lava Heat Vents + Devil Muzzle Fangs
    addPart(new THREE.CylinderGeometry(0.023, 0.025, 0.4, 14), matSteel, 0, 0.048, -0.3, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.021, 0.023, 0.39, 14), matObsidianHorn, 0, 0.006, -0.29, Math.PI / 2);

    // Articulated Left & Right Barrel Lava Gills (swing open to vent molten lava!)
    const lavaVentL = new THREE.Group();
    lavaVentL.position.set(-0.036, 0.028, -0.28);
    group.add(lavaVentL);
    const ventLPlate = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.37), matSkinHull);
    const ventLGlow = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.31), matMoltenLava);
    ventLGlow.position.x = 0.008;
    disposables.push(ventLPlate.geometry, ventLGlow.geometry);
    lavaVentL.add(ventLPlate, ventLGlow);

    const lavaVentR = new THREE.Group();
    lavaVentR.position.set(0.036, 0.028, -0.28);
    group.add(lavaVentR);
    const ventRPlate = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.37), matSkinHull);
    const ventRGlow = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.31), matMoltenLava);
    ventRGlow.position.x = -0.008;
    disposables.push(ventRPlate.geometry, ventRGlow.geometry);
    lavaVentR.add(ventRPlate, ventRGlow);

    // Forward Muzzle Devil Bayonet Fangs + Molten Collar
    addPart(new THREE.ConeGeometry(0.014, 0.1, 8), matInfernalBrass, -0.034, 0.008, -0.51, -Math.PI / 2);
    addPart(new THREE.ConeGeometry(0.014, 0.1, 8), matInfernalBrass, 0.034, 0.008, -0.51, -Math.PI / 2);
    addPart(new THREE.TorusGeometry(0.048, 0.007, 8, 22), matMoltenLava, 0, 0.03, -0.44);

    // 3 Orbiting Hellfire Ember Shards around compact barrel reactor
    const emberShards: THREE.Mesh[] = [];
    for (let si = 0; si < 3; si++) {
      const shard = addPart(
        new THREE.TetrahedronGeometry(0.016, 0),
        si === 0 ? matMoltenLava : matInfernalBrass,
        0,
        0.028,
        -0.25
      );
      shard.scale.set(0.75, 1.5, 0.75);
      emberShards.push(shard);
    }

    // 10 Erupting 3D Molten Lava Droplets & Magma Plumes (rise & swirl out of opened furnace during inspect!)
    const lavaGlobGeo = new THREE.IcosahedronGeometry(0.014, 1);
    const lavaShardGeo = new THREE.TetrahedronGeometry(0.015, 0);
    disposables.push(lavaGlobGeo, lavaShardGeo);
    const lavaDroplets: THREE.Mesh[] = [];
    for (let li = 0; li < 10; li++) {
      const isGlob = li % 2 === 0;
      const drop = new THREE.Mesh(
        isGlob ? lavaGlobGeo : lavaShardGeo,
        li % 3 === 0 ? matMoltenLava : li % 3 === 1 ? matBrimstoneCore : matVolcanicCrust
      );
      drop.scale.setScalar(0.001);
      group.add(drop);
      lavaDroplets.push(drop);
    }

    muzzleZ = -0.53;
    muzzleY = 0.042;

    animateFn = (elapsed: number, inspectAmount = 0, reloadProgress = 0, fireKick = 0) => {
      const rel = Math.max(0, Math.min(1, reloadProgress));
      const fk = Math.max(0, Math.min(1, fireKick));
      const relVent =
        rel > 0
          ? THREE.MathUtils.smoothstep(rel, 0.03, 0.22) *
            (1 - THREE.MathUtils.smoothstep(rel, 0.72, 0.96))
          : 0;
      const open = Math.max(Math.max(0, Math.min(1, inspectAmount)), relVent);
      const ventOpen = Math.max(open, fk * 0.55);
      const lockFlash = rel > 0.68 && rel < 0.92 ? Math.sin(((rel - 0.68) / 0.24) * Math.PI) : 0;

      const pulse = 0.5 + 0.5 * Math.sin(elapsed * (5.2 + open * 4.5));
      const fireHue = 0.008 + pulse * 0.065;

      matAccentGlow.emissive.setHSL(fireHue, 0.98, 0.52 + open * 0.12 + lockFlash * 0.16 + fk * 0.18);
      matAccentGlow.color.setHSL(fireHue + 0.03, 0.96, 0.66);
      matBrimstoneCore.emissive.setHSL(0.025 + pulse * 0.06, 0.98, 0.56 + open * 0.12 + fk * 0.18);
      matBrimstoneCore.emissiveIntensity = 2.8 + pulse * 0.8 + open * 2.8 + lockFlash * 2.4 + fk * 2.6;
      matMoltenLava.emissive.setHSL(0.035 + pulse * 0.075, 1.0, 0.55 + open * 0.16 + fk * 0.2);
      matMoltenLava.emissiveIntensity = 3.1 + pulse * 1.1 + open * 3.4 + lockFlash * 2.8 + fk * 3.0;
      matVolcanicCrust.emissiveIntensity = 0.8 + pulse * 0.45 + open * 1.65 + fk * 1.1;

      if (devilMaps) {
        matSkinHull.emissive.setHSL(fireHue, 0.96, 0.48 + pulse * 0.1);
        matSkinHull.emissiveIntensity = 1.45 + pulse * 0.35 + open * 1.3 + fk * 0.9;
        devilMaps.albedoMap.offset.x = (elapsed * (0.04 + open * 0.16)) % 1;
        devilMaps.albedoMap.offset.y = (elapsed * (0.02 + open * 0.09)) % 1;
        devilMaps.emissiveMap.offset.x = (elapsed * (0.1 + open * 0.32)) % 1;
        devilMaps.emissiveMap.offset.y = (-elapsed * (0.05 + open * 0.15)) % 1;
        devilMaps.roughnessMap.offset.copy(devilMaps.albedoMap.offset);
      } else if (singularityMaps) {
        const hue = (elapsed * (0.28 + open * 0.55)) % 1;
        matSkinHull.emissive.setHSL((hue + 0.14) % 1, 0.95, 0.58);
        matSkinHull.emissiveIntensity = 1.35 + pulse * 0.3 + open * 0.9 + fk * 0.8;
        singularityMaps.albedoMap.offset.x = (elapsed * (0.045 + open * 0.12)) % 1;
        singularityMaps.albedoMap.offset.y = (elapsed * (0.025 + open * 0.07)) % 1;
        singularityMaps.emissiveMap.offset.x = (elapsed * (0.09 + open * 0.2)) % 1;
        singularityMaps.emissiveMap.offset.y = (-elapsed * (0.045 + open * 0.1)) % 1;
        singularityMaps.roughnessMap.offset.copy(singularityMaps.albedoMap.offset);
      } else {
        skinTex.offset.x = (elapsed * (0.08 + open * 0.22)) % 1;
        skinTex.offset.y = (elapsed * (0.04 + open * 0.12)) % 1;
      }

      // Blast open side horned cowls, elevate prestige scope, eject & slam molten drum, flare barrel lava gills!
      cowlL.position.x = -0.05 - ventOpen * 0.082;
      cowlL.position.y = 0.014 - ventOpen * 0.012;
      cowlL.rotation.z = ventOpen * 0.58;
      cowlR.position.x = 0.05 + ventOpen * 0.082;
      cowlR.position.y = 0.014 - ventOpen * 0.012;
      cowlR.rotation.z = -ventOpen * 0.58;

      topShroud.position.y = 0.068 + ventOpen * 0.068;
      topShroud.rotation.x = -ventOpen * 0.08;

      lavaVentL.position.x = -0.036 - ventOpen * 0.038;
      lavaVentL.rotation.z = ventOpen * 0.42;
      lavaVentL.rotation.y = -ventOpen * 0.14;
      lavaVentR.position.x = 0.036 + ventOpen * 0.038;
      lavaVentR.rotation.z = -ventOpen * 0.42;
      lavaVentR.rotation.y = ventOpen * 0.14;

      magmaChannelL.position.x = -0.024 - ventOpen * 0.016;
      magmaChannelR.position.x = 0.024 + ventOpen * 0.016;
      magmaBed.scale.set(1 + ventOpen * 0.7, 1 + ventOpen * 0.9, 1);

      if (rel > 0) {
        if (rel < 0.38) {
          const ej = THREE.MathUtils.smoothstep(rel, 0.05, 0.36);
          drumGroup.position.set(0, -0.068 - ej * 0.19, -0.05 + ej * 0.04);
          drumGroup.rotation.x = ej * 0.55;
        } else if (rel < 0.72) {
          const ins = THREE.MathUtils.smoothstep(rel, 0.38, 0.7);
          drumGroup.position.set(0, THREE.MathUtils.lerp(-0.26, -0.068, ins), -0.05);
          drumGroup.rotation.x = (1 - ins) * 0.38;
        } else {
          drumGroup.position.set(0, -0.068 + lockFlash * 0.014, -0.05);
          drumGroup.rotation.x = 0;
        }
        drumGroup.rotation.z = elapsed * (2.4 + relVent * 12.0);
        const rack = rel > 0.72 && rel < 0.98 ? Math.sin(((rel - 0.72) / 0.26) * Math.PI) : 0;
        boltCarrier.position.z = -0.01 + rack * 0.15;
      } else {
        drumGroup.position.set(0, -0.068 - open * 0.064, -0.05);
        drumGroup.rotation.x = 0;
        drumGroup.rotation.z = elapsed * (1.4 + open * 7.8 + fk * 9.0);
        boltCarrier.position.z = -0.01 + Math.max(Math.sin(open * Math.PI) * 0.13, fk * 0.14);
      }

      const spinMult = 1 + open * 4.5 + relVent * 3.5 + fk * 4.2;
      furnaceGroup.position.y = 0.032 + Math.sin(elapsed * 5.6) * 0.008 + open * 0.045;
      furnaceCore.rotation.y = elapsed * 3.4 * spinMult;
      furnaceCore.rotation.x = elapsed * 2.2 * spinMult;
      furnaceCore.scale.setScalar(1 + open * (0.48 + pulse * 0.18) + lockFlash * 0.3 + fk * 0.32);

      // Volcanic obsidian crust petals bloom outward from core
      for (let pi = 0; pi < crustPetals.length; pi++) {
        const pang = (pi / crustPetals.length) * Math.PI * 2 + elapsed * (1.2 + open * 3.2);
        const prad = 0.022 + ventOpen * 0.044;
        const pMesh = crustPetals[pi];
        pMesh.position.set(Math.cos(pang) * prad, Math.sin(pang) * prad * 0.7 + open * 0.014, 0);
        pMesh.rotation.z = pang - Math.PI * 0.5;
        pMesh.scale.setScalar(0.65 + ventOpen * 0.65);
      }

      cageRingA.position.y = furnaceGroup.position.y;
      cageRingB.position.y = furnaceGroup.position.y;
      cageRingA.rotation.x = elapsed * 3.6 * spinMult;
      cageRingA.rotation.y = elapsed * 2.5 * spinMult;
      cageRingA.scale.setScalar(1 + ventOpen * 0.34);
      cageRingB.rotation.z = -elapsed * 4.4 * spinMult;
      cageRingB.scale.setScalar(1 + ventOpen * 0.34);

      if (ventOpen > 0.02) {
        lavaVortexRing.visible = true;
        lavaVortexRing.position.y = furnaceGroup.position.y + 0.01;
        lavaVortexRing.scale.setScalar(ventOpen * (1 + 0.16 * Math.sin(elapsed * 8) + lockFlash * 0.25));
        lavaVortexRing.rotation.x = Math.PI * 0.42 + Math.sin(elapsed * 3.4) * 0.25;
        lavaVortexRing.rotation.y = elapsed * 2.8;
      } else {
        lavaVortexRing.visible = false;
      }

      for (let i = 0; i < hellCoils.length; i++) {
        hellCoils[i].rotation.z = elapsed * (i % 2 === 0 ? 2.8 : -2.8) * spinMult;
        const sc = 1 + ventOpen * (0.18 + 0.22 * Math.sin(elapsed * 11 - i * 0.8));
        hellCoils[i].scale.setScalar(sc);
      }

      for (let si = 0; si < emberShards.length; si++) {
        const orbitAng = elapsed * (2.6 + open * 3.6) + (si * Math.PI * 2) / emberShards.length;
        const orbitR = 0.062 + ventOpen * 0.056;
        const shard = emberShards[si];
        shard.position.set(
          Math.cos(orbitAng) * orbitR,
          0.028 + Math.sin(orbitAng) * orbitR,
          -0.25 + Math.sin(elapsed * 4.2 + si) * 0.032
        );
        shard.rotation.y = elapsed * 4.2 + si;
        shard.rotation.x = elapsed * 2.8;
      }

      // Erupting 3D molten lava droplets rising and spiraling out of the volcanic breach
      for (let li = 0; li < lavaDroplets.length; li++) {
        const drop = lavaDroplets[li];
        if (open <= 0.02) {
          drop.visible = false;
          continue;
        }
        drop.visible = true;
        const cycle = (elapsed * (0.95 + (li % 3) * 0.22) + li * 0.13) % 1;
        const rise = Math.sin(cycle * Math.PI);
        const swirlAng = elapsed * 3.4 + li * 0.628 + cycle * 2.4;
        const rad = (0.028 + cycle * 0.105) * open;
        const zBase = li < 6 ? -0.13 : -0.27;
        drop.position.set(
          Math.cos(swirlAng) * rad,
          0.03 + cycle * 0.19 * open,
          zBase + Math.sin(swirlAng) * rad * 0.9
        );
        drop.rotation.x = elapsed * 4.5 + li;
        drop.rotation.y = elapsed * 3.2 - li;
        const dScale = open * rise * (0.75 + (li % 3) * 0.28);
        drop.scale.set(dScale, dScale * (1.25 - cycle * 0.35), dScale);
      }
    };
  } else if (weaponId === 'abyssal_rifle') {
    // =====================================================================
    // ADMIN WATER RIFLE: LEVIATHAN ABYSS X (HYDRO-TURBINE & CORAL-FIN HULL)
    // =====================================================================
    const matHydroSilver = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.95,
    });
    const matWaterGlass = new THREE.MeshPhysicalMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.95,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.72,
    });
    const matBiolumCore = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x22d3ee,
      emissiveIntensity: 2.9,
      roughness: 0.08,
    });
    disposables.push(matHydroSilver, matWaterGlass, matBiolumCore);

    // --- INTERIOR HYDRO-REACTOR & SPINNING TURBINE (Opens on Inspect) ---
    addPart(new THREE.BoxGeometry(0.036, 0.066, 0.56), matPolymer, 0, -0.004, 0.04);
    addPart(new THREE.CylinderGeometry(0.013, 0.013, 0.76, 12), matBiolumCore, 0, 0.03, -0.26, Math.PI / 2);
    // Dual Side Pressurized Fluid Conduits
    addPart(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 10), matWaterGlass, -0.032, 0.018, -0.14, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 10), matWaterGlass, 0.032, 0.018, -0.14, Math.PI / 2);

    // Spinning Hydro-Turbine Core
    const hydroCore = addPart(new THREE.OctahedronGeometry(0.032, 0), matBiolumCore, 0, 0.032, -0.14);
    const ringA = addPart(new THREE.TorusGeometry(0.044, 0.0045, 8, 22), matHydroSilver, 0, 0.032, -0.14);
    const ringB = addPart(new THREE.TorusGeometry(0.038, 0.004, 8, 22), matAccentGlow, 0, 0.032, -0.14, Math.PI / 2);

    // 4 Hydro-Compression Rings along barrel
    const hydroCoils: THREE.Mesh[] = [];
    for (let ci = 0; ci < 4; ci++) {
      const coil = addPart(
        new THREE.TorusGeometry(0.025, 0.0055, 8, 18),
        ci % 2 === 0 ? matBiolumCore : matHydroSilver,
        0,
        0.032,
        -0.27 - ci * 0.095
      );
      hydroCoils.push(coil);
    }

    // Reciprocating Bolt Carrier
    const boltCarrier = new THREE.Group();
    boltCarrier.position.set(0, 0.024, 0);
    group.add(boltCarrier);
    const boltBody = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.14), matSteel);
    const boltGlow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.1), matBiolumCore);
    disposables.push(boltBody.geometry, boltGlow.geometry);
    boltCarrier.add(boltBody, boltGlow);

    // Drop-down Translucent Hydro-Cell Magazine
    const magGroup = new THREE.Group();
    magGroup.position.set(0, -0.088, -0.05);
    group.add(magGroup);
    const magFrame = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.11, 0.088), matPolymer);
    const magLiquid = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.092, 0.068), matBiolumCore);
    disposables.push(magFrame.geometry, magLiquid.geometry);
    magLiquid.position.y = -0.01;
    magGroup.add(magFrame, magLiquid);

    // --- EXTERIOR WAVE-FIN ARMOR COWLS & TRIDENT OPTIC ---
    addPart(new THREE.BoxGeometry(0.056, 0.062, 0.25), matPolymer, 0, -0.014, 0.34);
    addPart(new THREE.BoxGeometry(0.044, 0.145, 0.072), matPolymer, 0, -0.092, 0.15, -0.22);

    const cowlL = new THREE.Group();
    cowlL.position.set(-0.044, 0.016, -0.06);
    group.add(cowlL);
    const plateL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.078, 0.44), matSkinHull);
    const finL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.034, 0.32), matHydroSilver);
    finL.position.set(-0.012, 0.025, -0.05);
    finL.rotation.z = 0.28;
    disposables.push(plateL.geometry, finL.geometry);
    cowlL.add(plateL, finL);

    const cowlR = new THREE.Group();
    cowlR.position.set(0.044, 0.016, -0.06);
    group.add(cowlR);
    const plateR = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.078, 0.44), matSkinHull);
    const finR = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.034, 0.32), matHydroSilver);
    finR.position.set(0.012, 0.025, -0.05);
    finR.rotation.z = -0.28;
    disposables.push(plateR.geometry, finR.geometry);
    cowlR.add(plateR, finR);

    // Lifting Dorsal Wave Shroud + Hydro Holographic Reflex Optic
    const topShroud = new THREE.Group();
    topShroud.position.set(0, 0.065, -0.02);
    group.add(topShroud);
    const topBridge = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.024, 0.42), matSkinHull);
    const opticBase = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.036, 0.12), matPolymer);
    opticBase.position.set(0, 0.03, 0.01);
    const opticArch = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 8, 18, Math.PI), matHydroSilver);
    opticArch.position.set(0, 0.048, 0.01);
    const opticHolodot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), matBiolumCore);
    opticHolodot.position.set(0, 0.055, 0.01);
    disposables.push(
      topBridge.geometry,
      opticBase.geometry,
      opticArch.geometry,
      opticHolodot.geometry
    );
    topShroud.add(topBridge, opticBase, opticArch, opticHolodot);

    // Twin Hydro-Pressure Barrels & Trident Side Prongs
    addPart(new THREE.CylinderGeometry(0.017, 0.019, 0.5, 14), matSteel, 0, 0.036, -0.37, Math.PI / 2);
    addPart(new THREE.BoxGeometry(0.018, 0.022, 0.46), matSkinHull, -0.028, 0.032, -0.35);
    addPart(new THREE.BoxGeometry(0.018, 0.022, 0.46), matSkinHull, 0.028, 0.032, -0.35);
    addPart(new THREE.ConeGeometry(0.01, 0.095, 8), matHydroSilver, -0.028, 0.032, -0.61, -Math.PI / 2);
    addPart(new THREE.ConeGeometry(0.01, 0.095, 8), matHydroSilver, 0.028, 0.032, -0.61, -Math.PI / 2);

    // 3 Orbiting Water-Crystal Droplets
    const waterShards: THREE.Mesh[] = [];
    for (let si = 0; si < 3; si++) {
      const drop = addPart(
        new THREE.OctahedronGeometry(0.013, 0),
        si === 0 ? matBiolumCore : matWaterGlass,
        0,
        0.032,
        -0.29
      );
      drop.scale.set(0.75, 1.45, 0.75);
      waterShards.push(drop);
    }

    muzzleZ = -0.64;
    muzzleY = 0.036;

    animateFn = (elapsed: number, inspectAmount = 0, reloadProgress = 0, fireKick = 0) => {
      const rel = Math.max(0, Math.min(1, reloadProgress));
      const kick = Math.max(0, Math.min(1, fireKick));
      const relVent =
        rel > 0
          ? THREE.MathUtils.smoothstep(rel, 0.04, 0.24) *
            (1 - THREE.MathUtils.smoothstep(rel, 0.72, 0.95))
          : 0;
      const open = Math.max(Math.max(0, Math.min(1, inspectAmount)), relVent);
      const wave = 0.5 + 0.5 * Math.sin(elapsed * (4.4 + open * 3.2 + kick * 2.5));
      const aquaHue = 0.5 + wave * 0.07;
      const lockFlash = rel > 0.68 && rel < 0.92 ? Math.sin(((rel - 0.68) / 0.24) * Math.PI) : 0;

      matAccentGlow.emissive.setHSL(aquaHue, 0.94, 0.55 + lockFlash * 0.14 + kick * 0.12);
      matAccentGlow.color.setHSL(aquaHue, 0.9, 0.72);
      matBiolumCore.emissive.setHSL(0.52 + wave * 0.06, 0.96, 0.58 + lockFlash * 0.16 + kick * 0.14);
      matBiolumCore.emissiveIntensity = 2.4 + wave * 0.65 + open * 1.9 + lockFlash * 2.2 + kick * 2.4;

      if (waterMaps) {
        matSkinHull.emissive.setHSL(aquaHue, 0.94, 0.5 + wave * 0.08);
        matSkinHull.emissiveIntensity = 1.4 + wave * 0.3 + open * 0.9 + kick * 0.8;
        waterMaps.albedoMap.offset.x = (elapsed * (0.045 + open * 0.12)) % 1;
        waterMaps.albedoMap.offset.y = (elapsed * (0.025 + open * 0.07)) % 1;
        waterMaps.emissiveMap.offset.x = (elapsed * (0.1 + open * 0.22)) % 1;
        waterMaps.emissiveMap.offset.y = (-elapsed * (0.05 + open * 0.11)) % 1;
        waterMaps.roughnessMap.offset.copy(waterMaps.albedoMap.offset);
      } else if (customMaps) {
        customMaps.albedoMap.offset.x = (elapsed * (0.045 + open * 0.12)) % 1;
        customMaps.emissiveMap.offset.x = (elapsed * (0.095 + open * 0.2)) % 1;
        customMaps.roughnessMap.offset.copy(customMaps.albedoMap.offset);
      } else {
        skinTex.offset.x = (elapsed * (0.08 + open * 0.16)) % 1;
      }

      // Open side hydro cowls, lift top shroud, eject & surge-insert hydro cell, cycle bolt carrier
      cowlL.position.x = -0.044 - open * 0.062 - kick * 0.014;
      cowlL.rotation.z = open * 0.44 + kick * 0.1;
      cowlR.position.x = 0.044 + open * 0.062 + kick * 0.014;
      cowlR.rotation.z = -open * 0.44 - kick * 0.1;
      topShroud.position.y = 0.065 + open * 0.048 + kick * 0.006;

      if (rel > 0) {
        if (rel < 0.38) {
          const ej = THREE.MathUtils.smoothstep(rel, 0.05, 0.36);
          magGroup.position.set(0, -0.088 - ej * 0.17, -0.05 + ej * 0.03);
          magGroup.rotation.set(ej * 0.44, 0, 0);
        } else if (rel < 0.72) {
          const ins = THREE.MathUtils.smoothstep(rel, 0.38, 0.7);
          magGroup.position.set(0, THREE.MathUtils.lerp(-0.26, -0.088, ins), -0.05);
          magGroup.rotation.set((1 - ins) * 0.32, 0, 0);
        } else {
          magGroup.position.set(0, -0.088 + lockFlash * 0.012, -0.05);
          magGroup.rotation.set(0, 0, 0);
        }
        const rack = rel > 0.72 && rel < 0.97 ? Math.sin(((rel - 0.72) / 0.25) * Math.PI) : 0;
        boltCarrier.position.z = rack * 0.135;
      } else {
        magGroup.position.set(0, -0.088 - open * 0.052, -0.05);
        magGroup.rotation.set(0, 0, 0);
        boltCarrier.position.z = Math.max(Math.sin(open * Math.PI) * 0.11, kick * 0.088);
      }

      const spinMult = 1 + open * 3.5 + relVent * 3.4 + kick * 3.0;
      hydroCore.rotation.y = elapsed * 3.0 * spinMult;
      hydroCore.rotation.x = elapsed * 1.8 * spinMult;
      hydroCore.scale.setScalar(1 + lockFlash * 0.35 + kick * 0.22);
      ringA.rotation.x = elapsed * 3.2 * spinMult;
      ringA.rotation.y = elapsed * 2.1 * spinMult;
      ringB.rotation.z = -elapsed * 3.8 * spinMult;

      for (let i = 0; i < hydroCoils.length; i++) {
        hydroCoils[i].rotation.z = elapsed * (i % 2 === 0 ? 2.5 : -2.5) * spinMult;
        const sc = 1 + open * 0.18 * Math.sin(elapsed * 9 - i * 0.7) + lockFlash * 0.16 + kick * 0.12;
        hydroCoils[i].scale.setScalar(sc);
      }

      for (let si = 0; si < waterShards.length; si++) {
        const ang =
          elapsed * (2.6 + open * 2.8 + relVent * 2.8 + kick * 2.2) +
          (si * Math.PI * 2) / waterShards.length;
        const rad = 0.056 + open * 0.038 - lockFlash * 0.022 + kick * 0.018;
        const sh = waterShards[si];
        sh.position.set(
          Math.cos(ang) * rad,
          0.032 + Math.sin(ang) * rad,
          -0.29 + Math.sin(elapsed * 3.8 + si) * 0.024
        );
        sh.rotation.y = elapsed * 3.5 + si;
        sh.rotation.z = elapsed * 2.2;
      }
    };
  } else if (spec.weaponClass === 'Sniper') {
    // 5 Distinct Snipers — contoured chassis, trigger guard, ventilated shroud, glass optics & fire-kick animations
    addPart(new THREE.BoxGeometry(0.072, 0.095, 0.58), matSkinHull, 0, 0, 0.06);
    addPart(new THREE.BoxGeometry(0.078, 0.032, 0.44), matSteel, 0, 0.036, 0.04); // reinforced upper receiver
    addPart(new THREE.BoxGeometry(0.048, 0.06, 0.28), matPolymer, 0, -0.015, 0.36);
    addPart(new THREE.BoxGeometry(0.054, 0.092, 0.034), matPolymer, 0, -0.022, 0.5); // cushioned buttpad
    addPart(new THREE.BoxGeometry(0.042, 0.14, 0.07), matPolymer, 0, -0.09, 0.16, -0.24);
    addPart(new THREE.BoxGeometry(0.018, 0.01, 0.085), matSteel, 0, -0.078, 0.08); // trigger guard
    addPart(new THREE.BoxGeometry(0.01, 0.032, 0.014), matAccentGlow, 0, -0.056, 0.095, 0.24); // trigger
    addPart(new THREE.BoxGeometry(0.01, 0.014, 0.26), matAccentGlow, -0.038, 0.012, 0.05); // charge indicator L
    addPart(new THREE.BoxGeometry(0.01, 0.014, 0.26), matAccentGlow, 0.038, 0.012, 0.05); // charge indicator R
    for (let ri = 0; ri < 6; ri++) {
      addPart(new THREE.BoxGeometry(0.044, 0.01, 0.02), matSteel, 0, 0.056, 0.16 - ri * 0.055);
    }
    const sniperMag = addPart(new THREE.BoxGeometry(0.046, 0.09, 0.08), matSkinHull, 0, -0.075, -0.06);
    const barrelRadius = weaponId === 'phantom_amr' ? 0.022 : 0.016;
    const sniperBarrel = addPart(
      new THREE.CylinderGeometry(barrelRadius, barrelRadius * 1.15, 0.66, 14),
      matSteel,
      0,
      0.036,
      -0.45,
      Math.PI / 2
    );
    const muzzleBrake = addPart(new THREE.BoxGeometry(0.054, 0.042, 0.105), matSkinHull, 0, 0.036, -0.76);
    addPart(new THREE.BoxGeometry(0.058, 0.012, 0.024), matAccentGlow, 0, 0.036, -0.78);

    let partsAnimate: ((elapsed: number, open: number, rel: number, kick: number) => void) | undefined;
    const magReloadY = (rel: number, baseY: number, baseRotX = 0) => {
      if (rel <= 0) return { y: baseY, rx: baseRotX };
      if (rel < 0.38) {
        const ej = THREE.MathUtils.smoothstep(rel, 0.05, 0.36);
        return { y: baseY - ej * 0.145, rx: baseRotX + ej * 0.42 };
      }
      if (rel < 0.72) {
        const ins = THREE.MathUtils.smoothstep(rel, 0.4, 0.7);
        return { y: THREE.MathUtils.lerp(baseY - 0.15, baseY, ins), rx: baseRotX + (1 - ins) * 0.3 };
      }
      return { y: baseY, rx: baseRotX };
    };

    if (weaponId === 'eclipse_rail') {
      const railL = addPart(new THREE.BoxGeometry(0.018, 0.022, 0.56), matSkinHull, -0.026, 0.036, -0.42);
      const railR = addPart(new THREE.BoxGeometry(0.018, 0.022, 0.56), matSkinHull, 0.026, 0.036, -0.42);
      const gaussRingA = addPart(new THREE.TorusGeometry(0.036, 0.006, 8, 18), matAccentGlow, 0, 0.036, -0.48);
      const gaussRingB = addPart(new THREE.TorusGeometry(0.036, 0.006, 8, 18), matAccentGlow, 0, 0.036, -0.62);
      partsAnimate = (elapsed, open, rel, kick) => {
        const vent = rel > 0 ? Math.sin(rel * Math.PI) : 0;
        const flare = Math.max(open, vent, kick * 0.85);
        const m = magReloadY(rel, -0.075, 0);
        sniperMag.position.y = m.y;
        sniperMag.rotation.x = m.rx;
        sniperBarrel.position.z = -0.45 + kick * 0.038;
        railL.position.x = -0.026 - flare * 0.028;
        railR.position.x = 0.026 + flare * 0.028;
        gaussRingA.rotation.z = elapsed * (2.2 + open * 7.5 + vent * 9.0 + kick * 8.0);
        gaussRingB.rotation.z = -elapsed * (2.6 + open * 8.2 + vent * 9.5 + kick * 8.5);
        gaussRingA.scale.setScalar(1 + flare * 0.3);
        gaussRingB.scale.setScalar(1 + flare * 0.3);
      };
    } else if (weaponId === 'solaris_longbow') {
      const solarWingL = addPart(new THREE.BoxGeometry(0.012, 0.045, 0.42), matAccentGlow, -0.034, 0.02, -0.34, 0, 0, 0.25);
      const solarWingR = addPart(new THREE.BoxGeometry(0.012, 0.045, 0.42), matAccentGlow, 0.034, 0.02, -0.34, 0, 0, -0.25);
      const solarCore = addPart(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 10), matAccentGlow, 0, 0.056, -0.32, Math.PI / 2);
      partsAnimate = (elapsed, open, rel, kick) => {
        const vent = rel > 0 ? Math.sin(rel * Math.PI) : 0;
        const ext = Math.max(open, vent, kick * 0.72);
        const m = magReloadY(rel, -0.075, 0);
        sniperMag.position.y = m.y;
        sniperMag.rotation.x = m.rx;
        sniperBarrel.position.z = -0.45 + kick * 0.035;
        solarWingL.position.x = -0.034 - ext * 0.036;
        solarWingL.rotation.z = 0.25 + ext * 0.72;
        solarWingR.position.x = 0.034 + ext * 0.036;
        solarWingR.rotation.z = -0.25 - ext * 0.72;
        solarCore.position.y = 0.056 + ext * 0.028;
        solarCore.rotation.y = elapsed * (1.5 + ext * 5.0);
      };
    } else if (weaponId === 'vanguard_sniper') {
      const boltGroup = new THREE.Group();
      boltGroup.position.set(0, 0.022, 0.06);
      group.add(boltGroup);
      const boltRod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8), matSteel);
      boltRod.position.set(0.036, 0, 0);
      boltRod.rotation.z = Math.PI / 2;
      const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), matAccentGlow);
      boltKnob.position.set(0.072, 0, 0);
      disposables.push(boltRod.geometry, boltKnob.geometry);
      boltGroup.add(boltRod, boltKnob);
      addPart(new THREE.BoxGeometry(0.056, 0.04, 0.32), matSkinHull, 0, 0.03, -0.28);
      const chamberRound = addPart(new THREE.CylinderGeometry(0.009, 0.009, 0.08, 8), matAccentGlow, 0.026, 0.036, 0.06, Math.PI / 2);
      partsAnimate = (_elapsed, open, rel, kick) => {
        const m = magReloadY(rel, -0.075, 0);
        sniperMag.position.y = m.y;
        sniperMag.rotation.x = m.rx;
        sniperBarrel.position.z = -0.45 + kick * 0.032;
        const relBolt = rel > 0.7 ? Math.sin(((rel - 0.7) / 0.3) * Math.PI) : 0;
        const pull = Math.max(Math.sin(open * Math.PI), relBolt, kick * 0.68);
        boltGroup.rotation.z = Math.max(Math.min(1, open * 2.2), relBolt, kick * 0.45) * 0.88;
        boltGroup.position.z = 0.06 + pull * 0.14;
        chamberRound.scale.setScalar(0.2 + pull * 0.9);
      };
    } else if (weaponId === 'specter_dmr') {
      const suppressor = addPart(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 14), matPolymer, 0, 0.036, -0.68, Math.PI / 2);
      const sideRail = addPart(new THREE.BoxGeometry(0.01, 0.016, 0.34), matAccentGlow, 0.038, 0.01, -0.24);
      partsAnimate = (elapsed, open, rel, kick) => {
        const drop = Math.sin(open * Math.PI);
        if (rel > 0) {
          const m = magReloadY(rel, -0.075, 0);
          sniperMag.position.y = m.y;
          sniperMag.rotation.x = m.rx;
        } else {
          sniperMag.position.y = -0.075 - drop * 0.095;
          sniperMag.rotation.x = drop * 0.38;
        }
        suppressor.position.z = -0.68 + kick * 0.028;
        sniperBarrel.position.z = -0.45 + kick * 0.025;
        sideRail.scale.y = 1 + Math.sin(elapsed * 8) * 0.25 * Math.max(open, rel > 0 ? 1 : 0, kick);
      };
    } else {
      // Phantom .50 AMR heavy bipod + wide sliding muzzle brake
      const heavyBrake = addPart(new THREE.BoxGeometry(0.072, 0.048, 0.11), matSteel, 0, 0.036, -0.78);
      const bipodL = addPart(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), matPolymer, -0.042, -0.055, -0.36, 0.3, 0, 0.22);
      const bipodR = addPart(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), matPolymer, 0.042, -0.055, -0.36, 0.3, 0, -0.22);
      partsAnimate = (_elapsed, open, rel, kick) => {
        const m = magReloadY(rel, -0.075, 0);
        sniperMag.position.y = m.y;
        sniperMag.rotation.x = m.rx;
        const relKick = rel > 0.72 ? Math.sin(((rel - 0.72) / 0.28) * Math.PI) : 0;
        const ext = Math.max(open, relKick);
        const barrelSlide = kick * 0.065;
        sniperBarrel.position.z = -0.45 + barrelSlide;
        heavyBrake.position.z = -0.78 - ext * 0.045 + barrelSlide;
        muzzleBrake.position.z = -0.76 - ext * 0.045 + barrelSlide;
        bipodL.rotation.x = 0.3 - open * 1.15;
        bipodL.rotation.z = 0.22 + open * 0.38;
        bipodR.rotation.x = 0.3 - open * 1.15;
        bipodR.rotation.z = -0.22 - open * 0.38;
      };
    }

    // Precision sniper scope + mounts + clearcoat glass lenses
    const scopeLen = weaponId === 'specter_dmr' ? 0.21 : 0.29;
    addPart(new THREE.BoxGeometry(0.026, 0.038, 0.026), matSteel, 0, 0.074, 0.04);
    addPart(new THREE.BoxGeometry(0.026, 0.038, 0.026), matSteel, 0, 0.074, -0.09);
    addPart(new THREE.CylinderGeometry(0.022, 0.028, scopeLen, 16), matPolymer, 0, 0.108, -0.02, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.029, 0.029, 0.02, 16), matSkinHull, 0, 0.108, -scopeLen * 0.5 - 0.015, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.023, 0.023, 0.008, 16), matOpticGlass, 0, 0.108, -scopeLen * 0.5 - 0.025, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.019, 0.019, 0.008, 16), matOpticGlass, 0, 0.108, scopeLen * 0.5 - 0.02, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.016, 0.016, 0.006, 14), matAccentGlow, 0, 0.108, scopeLen * 0.5 - 0.014, Math.PI / 2);
    addPart(new THREE.BoxGeometry(0.012, 0.024, 0.38), matAccentGlow, 0, 0.052, -0.08);
    muzzleZ = -0.8;
    muzzleY = 0.036;
    animateFn = (elapsed: number, inspectAmount = 0, reloadProgress = 0, fireKick = 0) =>
      partsAnimate?.(
        elapsed,
        Math.max(0, Math.min(1, inspectAmount)),
        Math.max(0, Math.min(1, reloadProgress)),
        Math.max(0, Math.min(1, fireKick))
      );
  } else if (spec.weaponClass === 'Shotgun') {
    // 4 Distinct Shotguns — heavy chassis, stock buttpad, trigger guard, vented shroud & punchy fire-kick
    addPart(new THREE.BoxGeometry(0.088, 0.102, 0.44), matSkinHull, 0, 0, 0.06);
    addPart(new THREE.BoxGeometry(0.094, 0.03, 0.38), matSteel, 0, 0.038, 0.04); // reinforced top plate
    addPart(new THREE.BoxGeometry(0.05, 0.068, 0.22), matPolymer, 0, -0.012, 0.32); // compact shotgun stock
    addPart(new THREE.BoxGeometry(0.056, 0.094, 0.03), matPolymer, 0, -0.018, 0.43); // rubber buttpad
    addPart(new THREE.BoxGeometry(0.048, 0.14, 0.075), matPolymer, 0, -0.09, 0.16, -0.24);
    addPart(new THREE.BoxGeometry(0.02, 0.01, 0.08), matSteel, 0, -0.08, 0.08); // trigger guard
    addPart(new THREE.BoxGeometry(0.01, 0.03, 0.014), matAccentGlow, 0, -0.058, 0.095, 0.24);
    for (let ri = 0; ri < 4; ri++) {
      addPart(new THREE.BoxGeometry(0.042, 0.01, 0.02), matSteel, 0, 0.058, 0.14 - ri * 0.055);
    }
    let partsAnimate: ((elapsed: number, open: number, rel: number, kick: number) => void) | undefined;

    if (weaponId === 'titan_double') {
      // Break-action hinge barrels + popping brass/crimson shells
      const shellL = addPart(new THREE.CylinderGeometry(0.017, 0.017, 0.065, 10), matAccentGlow, -0.022, 0.042, -0.14, Math.PI / 2);
      const shellR = addPart(new THREE.CylinderGeometry(0.017, 0.017, 0.065, 10), matAccentGlow, 0.022, 0.042, -0.14, Math.PI / 2);
      const breakGroup = new THREE.Group();
      breakGroup.position.set(0, 0.012, -0.14);
      group.add(breakGroup);
      const barL = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.48, 12), matSteel);
      barL.rotation.x = Math.PI / 2;
      barL.position.set(-0.022, 0.03, -0.14);
      const barR = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.48, 12), matSteel);
      barR.rotation.x = Math.PI / 2;
      barR.position.set(0.022, 0.03, -0.14);
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.044, 0.18), matSkinHull);
      fore.position.set(0, -0.007, -0.08);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.26), matAccentGlow);
      rib.position.set(0, 0.053, -0.1);
      const muzzleRing = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.036, 0.045), matSteel);
      muzzleRing.position.set(0, 0.03, -0.36);
      disposables.push(barL.geometry, barR.geometry, fore.geometry, rib.geometry, muzzleRing.geometry);
      breakGroup.add(barL, barR, fore, rib, muzzleRing);
      partsAnimate = (_elapsed, open, rel, kick) => {
        const relBreak =
          rel > 0
            ? THREE.MathUtils.smoothstep(rel, 0.06, 0.26) *
              (1 - THREE.MathUtils.smoothstep(rel, 0.72, 0.94))
            : 0;
        const brk = Math.max(open, relBreak * 1.15);
        breakGroup.rotation.x = -brk * 0.5 + kick * 0.045;
        breakGroup.position.z = -0.14 + kick * 0.032;
        const shellPop = rel > 0 ? Math.sin(Math.min(1, rel / 0.72) * Math.PI) * 0.085 : open * 0.045;
        shellL.position.z = -0.14 + shellPop;
        shellR.position.z = -0.14 + shellPop;
      };
    } else if (weaponId === 'hydra_auto_shot') {
      // Spinning rotary drum magazine + lifting vented heat shroud
      const hydraBarrel = addPart(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 14), matSteel, 0, 0.042, -0.26, Math.PI / 2);
      const drumMesh = addPart(new THREE.CylinderGeometry(0.078, 0.078, 0.09, 14), matSkinHull, 0, -0.08, -0.04, Math.PI / 2);
      const heatShroud = addPart(new THREE.BoxGeometry(0.076, 0.058, 0.24), matPolymer, 0, 0.038, -0.22);
      const topRail = addPart(new THREE.BoxGeometry(0.016, 0.018, 0.28), matAccentGlow, 0, 0.072, -0.2);
      addPart(new THREE.CylinderGeometry(0.03, 0.026, 0.06, 12), matSteel, 0, 0.042, -0.49, Math.PI / 2); // choke brake
      partsAnimate = (elapsed, open, rel, kick) => {
        const vent = rel > 0 ? Math.sin(rel * Math.PI) : 0;
        let drumY = -0.08 - open * 0.032;
        if (rel > 0) {
          drumY =
            rel < 0.38
              ? -0.08 - THREE.MathUtils.smoothstep(rel, 0.05, 0.36) * 0.14
              : rel < 0.72
                ? THREE.MathUtils.lerp(-0.22, -0.08, THREE.MathUtils.smoothstep(rel, 0.4, 0.7))
                : -0.08;
        }
        drumMesh.position.y = drumY;
        drumMesh.rotation.z = elapsed * (0.4 + open * 6.5 + vent * 9.5 + kick * 12.0);
        hydraBarrel.position.z = -0.26 + kick * 0.042;
        heatShroud.position.y = 0.038 + Math.max(open, vent, kick * 0.45) * 0.03;
        topRail.position.y = 0.072 + Math.max(open, vent, kick * 0.45) * 0.03;
      };
    } else if (weaponId === 'frostbite_sg') {
      // Flaring cryo radiator fins + spinning frost core
      const cryoBarrel = addPart(new THREE.CylinderGeometry(0.02, 0.022, 0.52, 14), matSteel, 0, 0.042, -0.31, Math.PI / 2);
      addPart(new THREE.BoxGeometry(0.066, 0.055, 0.22), matSkinHull, 0, -0.008, -0.24);
      const cryoFinL = addPart(new THREE.BoxGeometry(0.012, 0.032, 0.28), matAccentGlow, -0.038, 0.025, -0.24);
      const cryoFinR = addPart(new THREE.BoxGeometry(0.012, 0.032, 0.28), matAccentGlow, 0.038, 0.025, -0.24);
      const frostCore = addPart(new THREE.OctahedronGeometry(0.022, 0), matAccentGlow, 0, 0.07, -0.18);
      partsAnimate = (elapsed, open, rel, kick) => {
        const vent = rel > 0 ? Math.sin(rel * Math.PI) : 0;
        const ext = Math.max(open, vent, kick * 0.75);
        cryoBarrel.position.z = -0.31 + kick * 0.035;
        cryoFinL.position.x = -0.038 - ext * 0.044;
        cryoFinL.rotation.z = ext * 0.5;
        cryoFinR.position.x = 0.038 + ext * 0.044;
        cryoFinR.rotation.z = -ext * 0.5;
        frostCore.position.y = 0.07 + ext * 0.04;
        frostCore.rotation.y = elapsed * (1.8 + ext * 7.0);
        frostCore.scale.setScalar(0.75 + ext * 0.72);
      };
    } else {
      // Scatter-X Tactical Pump: double-rack pump forend + glowing breech check
      const sgBarrel = addPart(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 14), matSteel, 0, 0.042, -0.28, Math.PI / 2);
      addPart(new THREE.CylinderGeometry(0.018, 0.018, 0.38, 12), matPolymer, 0, -0.004, -0.25, Math.PI / 2);
      const pumpFore = addPart(new THREE.BoxGeometry(0.065, 0.055, 0.17), matSkinHull, 0, -0.01, -0.22);
      const breechPort = addPart(new THREE.BoxGeometry(0.024, 0.02, 0.08), matAccentGlow, 0.04, 0.022, -0.02);
      addPart(new THREE.BoxGeometry(0.016, 0.024, 0.014), matAccentGlow, 0, 0.076, -0.46);
      partsAnimate = (_elapsed, open, rel, kick) => {
        const relRack = rel > 0.65 ? Math.sin(((rel - 0.65) / 0.35) * Math.PI) : 0;
        const rack = Math.max(Math.abs(Math.sin(open * Math.PI * 2)), relRack * 1.15, kick * 0.85);
        sgBarrel.position.z = -0.28 + kick * 0.028;
        pumpFore.position.z = -0.22 + rack * 0.105;
        breechPort.position.z = -0.02 + rack * 0.055;
      };
    }
    // Reflex sight frame with glass lens on non-break shotguns
    if (weaponId !== 'titan_double') {
      addPart(new THREE.BoxGeometry(0.048, 0.036, 0.054), matPolymer, 0, 0.078, 0.04);
      addPart(new THREE.BoxGeometry(0.034, 0.024, 0.006), matOpticGlass, 0, 0.082, 0.036);
      addPart(new THREE.BoxGeometry(0.01, 0.01, 0.006), matAccentGlow, 0, 0.082, 0.038);
    }
    muzzleZ = -0.54;
    muzzleY = 0.042;
    animateFn = (elapsed: number, inspectAmount = 0, reloadProgress = 0, fireKick = 0) =>
      partsAnimate?.(
        elapsed,
        Math.max(0, Math.min(1, inspectAmount)),
        Math.max(0, Math.min(1, reloadProgress)),
        Math.max(0, Math.min(1, fireKick))
      );
  } else if (spec.weaponClass === 'Launcher') {
    // 2 Distinct Explosive Launchers — shoulder chassis, warheads, glass optic & heavy recoil
    addPart(new THREE.BoxGeometry(0.11, 0.11, 0.44), matSkinHull, 0, -0.01, 0.05);
    addPart(new THREE.BoxGeometry(0.088, 0.125, 0.14), matPolymer, 0, -0.015, 0.28); // shoulder stock
    addPart(new THREE.BoxGeometry(0.05, 0.14, 0.07), matPolymer, 0, -0.1, 0.12, -0.2);
    addPart(new THREE.BoxGeometry(0.022, 0.01, 0.078), matSteel, 0, -0.09, 0.04);
    addPart(new THREE.BoxGeometry(0.014, 0.02, 0.34), matAccentGlow, -0.058, 0.005, 0.03);
    addPart(new THREE.BoxGeometry(0.014, 0.02, 0.34), matAccentGlow, 0.058, 0.005, 0.03);
    let partsAnimate: ((elapsed: number, open: number, rel: number, kick: number) => void) | undefined;

    if (weaponId === 'typhoon_rpg') {
      // Twin side-by-side rocket pods with glowing warhead noses + exhaust rings
      const podL = new THREE.Group();
      podL.position.set(-0.045, 0.04, -0.24);
      group.add(podL);
      const tubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.44, 14), matSteel);
      tubeL.rotation.x = Math.PI / 2;
      const ringL = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.009, 8, 18), matAccentGlow);
      ringL.position.z = -0.22;
      const warheadL = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.08, 10), matAccentGlow);
      warheadL.rotation.x = -Math.PI / 2;
      warheadL.position.z = -0.23;
      disposables.push(tubeL.geometry, ringL.geometry, warheadL.geometry);
      podL.add(tubeL, ringL, warheadL);

      const podR = new THREE.Group();
      podR.position.set(0.045, 0.04, -0.24);
      group.add(podR);
      const tubeR = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.44, 14), matSteel);
      tubeR.rotation.x = Math.PI / 2;
      const ringR = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.009, 8, 18), matAccentGlow);
      ringR.position.z = -0.22;
      const warheadR = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.08, 10), matAccentGlow);
      warheadR.rotation.x = -Math.PI / 2;
      warheadR.position.z = -0.23;
      disposables.push(tubeR.geometry, ringR.geometry, warheadR.geometry);
      podR.add(tubeR, ringR, warheadR);

      partsAnimate = (elapsed, open, rel, kick) => {
        const vent = rel > 0 ? Math.sin(rel * Math.PI) : 0;
        const ext = Math.max(open, vent, kick * 0.55);
        podL.position.x = -0.045 - ext * 0.032;
        podR.position.x = 0.045 + ext * 0.032;
        podL.position.z = -0.24 + kick * 0.065;
        podR.position.z = -0.24 + kick * 0.065;
        podL.rotation.x = ext * 0.16;
        podR.rotation.x = ext * 0.16;
        ringL.rotation.z = elapsed * (1.4 + ext * 7.0 + kick * 8.0);
        ringR.rotation.z = -elapsed * (1.4 + ext * 7.0 + kick * 8.0);
        const whVis = rel > 0.12 && rel < 0.6 ? 0.25 : 1 - kick * 0.5;
        warheadL.scale.setScalar(whVis);
        warheadR.scale.setScalar(whVis);
      };
    } else {
      // Helios rotary drum launcher: spinning 4-cell drum + flip-up solar sight + plasma core barrel
      const novaDrum = addPart(new THREE.CylinderGeometry(0.082, 0.082, 0.18, 8), matSkinHull, 0, 0.015, -0.06, Math.PI / 2);
      const novaBarrel = addPart(new THREE.CylinderGeometry(0.055, 0.048, 0.34, 16), matSteel, 0, 0.035, -0.32, Math.PI / 2);
      const muzzleRing = addPart(new THREE.TorusGeometry(0.056, 0.012, 10, 20), matAccentGlow, 0, 0.035, -0.46);
      const solarSight = addPart(new THREE.BoxGeometry(0.038, 0.036, 0.14), matPolymer, 0, 0.09, -0.06);
      addPart(new THREE.BoxGeometry(0.028, 0.024, 0.008), matOpticGlass, 0, 0.09, -0.06);
      addPart(new THREE.BoxGeometry(0.014, 0.014, 0.01), matAccentGlow, 0, 0.09, -0.05);
      partsAnimate = (elapsed, open, rel, kick) => {
        const vent = rel > 0 ? Math.sin(rel * Math.PI) : 0;
        const ext = Math.max(open, vent, kick * 0.65);
        let drumY = 0.015 - open * 0.022;
        if (rel > 0) {
          drumY =
            rel < 0.38
              ? 0.015 - THREE.MathUtils.smoothstep(rel, 0.05, 0.36) * 0.11
              : rel < 0.74
                ? THREE.MathUtils.lerp(-0.095, 0.015, THREE.MathUtils.smoothstep(rel, 0.4, 0.72))
                : 0.015;
        }
        novaDrum.rotation.z = elapsed * (0.4 + open * 4.5 + vent * 10.5 + kick * 12.0);
        novaDrum.position.y = drumY;
        novaBarrel.position.z = -0.32 + kick * 0.055;
        solarSight.position.y = 0.09 + ext * 0.042;
        muzzleRing.position.z = -0.46 + kick * 0.055;
        muzzleRing.scale.setScalar(1 + ext * 0.32);
      };
    }
    muzzleZ = -0.5;
    muzzleY = 0.038;
    animateFn = (elapsed: number, inspectAmount = 0, reloadProgress = 0, fireKick = 0) =>
      partsAnimate?.(
        elapsed,
        Math.max(0, Math.min(1, inspectAmount)),
        Math.max(0, Math.min(1, reloadProgress)),
        Math.max(0, Math.min(1, fireKick))
      );
  } else if (spec.weaponClass === 'Rifle') {
    // 4 Distinct Rifles — contoured stock, buttpad, trigger guard, ventilated shroud, glass ACOG & bolt recoil
    addPart(new THREE.BoxGeometry(0.075, 0.095, 0.56), matSkinHull, 0, 0, 0.04);
    addPart(new THREE.BoxGeometry(0.08, 0.034, 0.48), matSteel, 0, 0.038, 0.02); // upper receiver
    addPart(new THREE.BoxGeometry(0.046, 0.062, 0.24), matPolymer, 0, -0.01, 0.34); // buttstock
    addPart(new THREE.BoxGeometry(0.052, 0.088, 0.03), matPolymer, 0, -0.018, 0.46); // buttpad
    addPart(new THREE.BoxGeometry(0.045, 0.15, 0.075), matPolymer, 0, -0.09, 0.14, -0.22);
    addPart(new THREE.BoxGeometry(0.018, 0.01, 0.08), matSteel, 0, -0.078, 0.065); // trigger guard
    addPart(new THREE.BoxGeometry(0.01, 0.028, 0.012), matAccentGlow, 0, -0.056, 0.078, 0.22);
    addPart(new THREE.BoxGeometry(0.01, 0.014, 0.28), matAccentGlow, -0.04, 0.012, 0.02);
    addPart(new THREE.BoxGeometry(0.01, 0.014, 0.28), matAccentGlow, 0.04, 0.012, 0.02);
    for (let ri = 0; ri < 5; ri++) {
      addPart(new THREE.BoxGeometry(0.042, 0.01, 0.018), matSteel, 0, 0.058, 0.15 - ri * 0.052);
    }
    const rifleMag = addPart(new THREE.BoxGeometry(0.044, 0.14, 0.064), matPolymer, 0, -0.1, -0.05, 0.18);
    let partsAnimate: ((elapsed: number, open: number, rel: number, kick: number) => void) | undefined;
    const rifleMagReload = (rel: number) => {
      if (rel <= 0) return null;
      if (rel < 0.38) {
        const ej = THREE.MathUtils.smoothstep(rel, 0.05, 0.36);
        return { y: -0.1 - ej * 0.145, rx: 0.18 + ej * 0.44 };
      }
      if (rel < 0.72) {
        const ins = THREE.MathUtils.smoothstep(rel, 0.38, 0.7);
        return { y: THREE.MathUtils.lerp(-0.245, -0.1, ins), rx: 0.18 + (1 - ins) * 0.32 };
      }
      return { y: -0.1, rx: 0.18 };
    };

    if (weaponId === 'rail_carbine') {
      const railL = addPart(new THREE.BoxGeometry(0.024, 0.028, 0.48), matSteel, -0.024, 0.032, -0.36);
      const railR = addPart(new THREE.BoxGeometry(0.024, 0.028, 0.48), matSteel, 0.024, 0.032, -0.36);
      const railSpine = addPart(new THREE.BoxGeometry(0.018, 0.016, 0.42), matAccentGlow, 0, 0.032, -0.34);
      partsAnimate = (elapsed, open, rel, kick) => {
        const vent = rel > 0 ? Math.sin(rel * Math.PI) : 0;
        const flare = Math.max(open, vent, kick * 0.75);
        const m = rifleMagReload(rel);
        if (m) {
          rifleMag.position.y = m.y;
          rifleMag.rotation.x = m.rx;
        }
        railL.position.x = -0.024 - flare * 0.028;
        railR.position.x = 0.024 + flare * 0.028;
        railL.position.z = -0.36 + kick * 0.024;
        railR.position.z = -0.36 + kick * 0.024;
        railSpine.scale.set(
          1 + flare * 0.42,
          1 + flare * 0.42 + Math.sin(elapsed * 9) * 0.12 * flare,
          1
        );
      };
    } else if (weaponId === 'ronin_rifle') {
      const roninBarrel = addPart(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 14), matSteel, 0, 0.035, -0.34, Math.PI / 2);
      const katanaBlade = addPart(new THREE.BoxGeometry(0.012, 0.038, 0.36), matAccentGlow, 0, -0.01, -0.38);
      addPart(new THREE.BoxGeometry(0.064, 0.042, 0.28), matSkinHull, 0, 0.025, -0.2);
      partsAnimate = (_elapsed, open, rel, kick) => {
        const m = rifleMagReload(rel);
        if (m) {
          rifleMag.position.y = m.y;
          rifleMag.rotation.x = m.rx;
        }
        const snap = rel > 0.7 ? Math.sin(((rel - 0.7) / 0.3) * Math.PI) : 0;
        const ext = Math.max(open, snap * 0.85, kick * 0.45);
        roninBarrel.position.z = -0.34 + kick * 0.026;
        katanaBlade.position.z = -0.38 - ext * 0.14;
        katanaBlade.scale.set(1, 1 + ext * 0.38, 1 + ext * 0.18);
      };
    } else if (weaponId === 'apex_laser') {
      const apexBarrel = addPart(new THREE.CylinderGeometry(0.02, 0.022, 0.46, 14), matSteel, 0, 0.034, -0.35, Math.PI / 2);
      const ringA = addPart(new THREE.TorusGeometry(0.034, 0.007, 8, 18), matAccentGlow, 0, 0.034, -0.34);
      const ringB = addPart(new THREE.TorusGeometry(0.034, 0.007, 8, 18), matAccentGlow, 0, 0.034, -0.48);
      partsAnimate = (elapsed, open, rel, kick) => {
        const vent = rel > 0 ? Math.sin(rel * Math.PI) : 0;
        const ext = Math.max(open, vent, kick * 0.8);
        const m = rifleMagReload(rel);
        if (m) {
          rifleMag.position.y = m.y;
          rifleMag.rotation.x = m.rx;
        }
        apexBarrel.position.z = -0.35 + kick * 0.022;
        ringA.position.z = -0.34 + ext * 0.045;
        ringB.position.z = -0.48 - ext * 0.055;
        ringA.rotation.z = elapsed * (2.0 + ext * 7.5);
        ringB.rotation.z = -elapsed * (2.4 + ext * 8.0);
        ringA.scale.setScalar(1 + ext * 0.28);
        ringB.scale.setScalar(1 + ext * 0.28);
      };
    } else {
      // Valkyrie Assault-7: tactical bolt cycle + compensator + curved mag check
      const valkBarrel = addPart(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 14), matSteel, 0, 0.035, -0.34, Math.PI / 2);
      addPart(new THREE.BoxGeometry(0.046, 0.034, 0.068), matSteel, 0, 0.035, -0.54); // slotted compensator
      addPart(new THREE.BoxGeometry(0.062, 0.055, 0.26), matSkinHull, 0, 0.025, -0.2);
      const topRail = addPart(new THREE.BoxGeometry(0.014, 0.016, 0.26), matAccentGlow, 0, 0.068, -0.18);
      const boltHandle = addPart(new THREE.BoxGeometry(0.032, 0.016, 0.06), matAccentGlow, 0.038, 0.028, 0.02);
      partsAnimate = (_elapsed, open, rel, kick) => {
        const m = rifleMagReload(rel);
        if (m) {
          rifleMag.position.y = m.y;
          rifleMag.rotation.x = m.rx;
        } else {
          const pull = Math.sin(open * Math.PI);
          rifleMag.position.y = -0.1 - pull * 0.095;
          rifleMag.rotation.x = 0.18 + pull * 0.35;
        }
        valkBarrel.position.z = -0.34 + kick * 0.024;
        const relBolt = rel > 0.72 ? Math.sin(((rel - 0.72) / 0.28) * Math.PI) : 0;
        boltHandle.position.z =
          0.02 + Math.max(Math.abs(Math.sin(open * Math.PI * 1.5)), relBolt, kick * 0.85) * 0.11;
        topRail.position.y = 0.068 + open * 0.014;
      };
    }
    // Reflex / ACOG optic with clearcoat glass lenses & riser
    addPart(new THREE.BoxGeometry(0.028, 0.026, 0.09), matSteel, 0, 0.068, -0.02);
    addPart(new THREE.CylinderGeometry(0.02, 0.024, 0.16, 14), matPolymer, 0, 0.095, -0.02, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.021, 0.021, 0.008, 14), matOpticGlass, 0, 0.095, -0.1, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.017, 0.017, 0.008, 14), matOpticGlass, 0, 0.095, 0.058, Math.PI / 2);
    addPart(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 12), matAccentGlow, 0, 0.095, 0.063, Math.PI / 2);
    muzzleZ = -0.58;
    muzzleY = 0.035;
    animateFn = (elapsed: number, inspectAmount = 0, reloadProgress = 0, fireKick = 0) =>
      partsAnimate?.(
        elapsed,
        Math.max(0, Math.min(1, inspectAmount)),
        Math.max(0, Math.min(1, reloadProgress)),
        Math.max(0, Math.min(1, fireKick))
      );
  } else {
    // 5 Distinct SMGs — folding PDW stock, trigger guard, glass holo optic, blowback upper slide & kick animations
    const compact = weaponId === 'viper_micro';
    const bodyLen = compact ? 0.34 : 0.44;
    addPart(new THREE.BoxGeometry(0.078, 0.096, bodyLen), matSkinHull, 0, 0, 0.02);
    if (!compact) {
      addPart(new THREE.BoxGeometry(0.036, 0.022, 0.18), matSteel, 0, 0.018, 0.28); // skeleton PDW stock bar
      addPart(new THREE.BoxGeometry(0.044, 0.072, 0.026), matPolymer, 0, 0.005, 0.37); // buttpad
    }
    const upperSlide = addPart(new THREE.BoxGeometry(0.066, 0.05, bodyLen * 0.82), matSteel, 0, 0.06, -0.02);
    const smgBarrel = addPart(
      new THREE.CylinderGeometry(0.015, 0.015, compact ? 0.2 : 0.28, 14),
      matSteel,
      0,
      0.052,
      -0.24,
      Math.PI / 2
    );
    addPart(new THREE.CylinderGeometry(0.02, 0.018, 0.055, 12), matSkinHull, 0, 0.052, compact ? -0.33 : -0.39, Math.PI / 2);
    addPart(new THREE.BoxGeometry(0.04, 0.135, 0.066), matPolymer, 0, -0.088, 0.11, -0.2);
    addPart(new THREE.BoxGeometry(0.018, 0.009, 0.074), matSteel, 0, -0.076, 0.045); // trigger guard
    addPart(new THREE.BoxGeometry(0.009, 0.026, 0.011), matAccentGlow, 0, -0.056, 0.056, 0.2);
    const smgMag = addPart(new THREE.BoxGeometry(0.042, compact ? 0.18 : 0.15, 0.054), matAccentGlow, 0, -0.1, -0.04, 0.18);
    let partsAnimate: ((elapsed: number, open: number, rel: number, kick: number) => void) | undefined;
    const smgMagReload = (rel: number) => {
      if (rel <= 0) return null;
      if (rel < 0.36) {
        const ej = THREE.MathUtils.smoothstep(rel, 0.04, 0.34);
        return { y: -0.1 - ej * 0.14, rx: 0.18 + ej * 0.42 };
      }
      if (rel < 0.7) {
        const ins = THREE.MathUtils.smoothstep(rel, 0.36, 0.68);
        return { y: THREE.MathUtils.lerp(-0.24, -0.1, ins), rx: 0.18 + (1 - ins) * 0.3 };
      }
      return { y: -0.1, rx: 0.18 };
    };

    if (weaponId === 'tempest_pdw') {
      const stabFore = addPart(new THREE.BoxGeometry(0.058, 0.075, 0.14), matSkinHull, 0, -0.04, -0.15, 0.2);
      const wingL = addPart(new THREE.BoxGeometry(0.014, 0.02, 0.18), matAccentGlow, -0.042, 0.018, -0.08);
      const wingR = addPart(new THREE.BoxGeometry(0.014, 0.02, 0.18), matAccentGlow, 0.042, 0.018, -0.08);
      partsAnimate = (_elapsed, open, rel, kick) => {
        const vent = rel > 0 ? Math.sin(rel * Math.PI) : 0;
        const m = smgMagReload(rel);
        if (m) {
          smgMag.position.y = m.y;
          smgMag.rotation.x = m.rx;
        }
        upperSlide.position.z = -0.02 + kick * 0.065;
        smgBarrel.position.z = -0.24 + kick * 0.018;
        wingL.position.x = -0.042 - Math.max(open, vent, kick * 0.5) * 0.028;
        wingR.position.x = 0.042 + Math.max(open, vent, kick * 0.5) * 0.028;
        stabFore.position.y = -0.04 - open * 0.024;
      };
    } else if (weaponId === 'inferno_smg') {
      const magmaSleeve = addPart(new THREE.CylinderGeometry(0.024, 0.024, 0.18, 12), matSkinHull, 0, 0.052, -0.26, Math.PI / 2);
      const magmaRing = addPart(new THREE.TorusGeometry(0.028, 0.006, 8, 16), matAccentGlow, 0, 0.052, -0.22);
      partsAnimate = (elapsed, open, rel, kick) => {
        const vent = rel > 0 ? Math.sin(rel * Math.PI) : 0;
        const flare = Math.max(open, vent, kick * 0.65);
        const m = smgMagReload(rel);
        if (m) {
          smgMag.position.y = m.y;
          smgMag.rotation.x = m.rx;
        }
        upperSlide.position.z = -0.02 + kick * 0.06;
        magmaSleeve.position.z = -0.26 - flare * 0.075;
        magmaRing.scale.setScalar(1 + flare * 0.35);
        magmaRing.rotation.z = elapsed * (2 + flare * 7.5);
      };
    } else if (weaponId === 'zenith_burst') {
      const goldAccent = addPart(new THREE.BoxGeometry(0.084, 0.022, 0.26), matAccentGlow, 0, 0.048, -0.12);
      partsAnimate = (_elapsed, open, rel, kick) => {
        const m = smgMagReload(rel);
        if (m) {
          smgMag.position.y = m.y;
          smgMag.rotation.x = m.rx;
        }
        const slideRel = rel > 0.7 ? Math.sin(((rel - 0.7) / 0.3) * Math.PI) : 0;
        const pull = Math.max(Math.sin(open * Math.PI), slideRel, kick * 0.85);
        upperSlide.position.z = -0.02 + pull * 0.095;
        goldAccent.position.z = -0.12 + pull * 0.045;
      };
    } else if (weaponId === 'viper_micro') {
      const voltBarL = addPart(new THREE.BoxGeometry(0.01, 0.018, 0.2), matAccentGlow, -0.042, 0.02, -0.02);
      const voltBarR = addPart(new THREE.BoxGeometry(0.01, 0.018, 0.2), matAccentGlow, 0.042, 0.02, -0.02);
      partsAnimate = (elapsed, open, rel, kick) => {
        const m = smgMagReload(rel);
        if (m) {
          smgMag.position.y = m.y;
          smgMag.rotation.x = m.rx;
        } else {
          smgMag.position.y = -0.1 - Math.sin(open * Math.PI) * 0.07;
        }
        const slideRel = rel > 0.72 ? Math.sin(((rel - 0.72) / 0.28) * Math.PI) : 0;
        upperSlide.position.z = -0.02 + Math.max(slideRel, kick * 0.85) * 0.075;
        const pulse = Math.max(open, rel > 0 ? 1 : 0, kick);
        voltBarL.scale.y = 1 + Math.sin(elapsed * 12) * 0.3 * pulse;
        voltBarR.scale.y = 1 + Math.sin(elapsed * 12) * 0.3 * pulse;
      };
    } else {
      // Pulse-9 SMG: charging handle snap + blowback upper slide + quick mag drop/insert
      const chargeHandle = addPart(new THREE.BoxGeometry(0.036, 0.014, 0.04), matAccentGlow, -0.046, 0.058, -0.06);
      partsAnimate = (_elapsed, open, rel, kick) => {
        const m = smgMagReload(rel);
        if (m) {
          smgMag.position.y = m.y;
          smgMag.rotation.x = m.rx;
        } else {
          const drop = Math.sin(open * Math.PI);
          smgMag.position.y = -0.1 - drop * 0.085;
          smgMag.rotation.x = 0.18 + drop * 0.32;
        }
        const relRack = rel > 0.7 ? Math.sin(((rel - 0.7) / 0.3) * Math.PI) : 0;
        const cycle = Math.max(Math.abs(Math.sin(open * Math.PI * 1.5)), relRack, kick * 0.85);
        upperSlide.position.z = -0.02 + kick * 0.06;
        chargeHandle.position.z = -0.06 + cycle * 0.1;
      };
    }
    // Holosight frame with clearcoat optic glass & dot reticle
    addPart(new THREE.BoxGeometry(0.052, 0.014, 0.074), matPolymer, 0, 0.086, 0.02);
    addPart(new THREE.BoxGeometry(0.008, 0.038, 0.062), matPolymer, -0.022, 0.106, 0.02);
    addPart(new THREE.BoxGeometry(0.008, 0.038, 0.062), matPolymer, 0.022, 0.106, 0.02);
    addPart(new THREE.BoxGeometry(0.052, 0.008, 0.062), matPolymer, 0, 0.125, 0.02);
    addPart(new THREE.BoxGeometry(0.036, 0.032, 0.006), matOpticGlass, 0, 0.106, 0.018);
    addPart(new THREE.BoxGeometry(0.01, 0.01, 0.006), matAccentGlow, 0, 0.106, 0.02);
    muzzleZ = compact ? -0.36 : -0.44;
    muzzleY = 0.052;
    animateFn = (elapsed: number, inspectAmount = 0, reloadProgress = 0, fireKick = 0) =>
      partsAnimate?.(
        elapsed,
        Math.max(0, Math.min(1, inspectAmount)),
        Math.max(0, Math.min(1, reloadProgress)),
        Math.max(0, Math.min(1, fireKick))
      );
  }

  if (customMaps && spec.weaponClass !== 'Admin') {
    const prevPartsAnimate = animateFn;
    animateFn = (elapsed: number, inspectAmount = 0, reloadProgress = 0, fireKick = 0) => {
      prevPartsAnimate?.(elapsed, inspectAmount, reloadProgress, fireKick);
      const kick = Math.max(0, Math.min(1, fireKick));
      const open = Math.max(
        Math.max(0, Math.min(1, inspectAmount)),
        reloadProgress > 0 ? Math.sin(reloadProgress * Math.PI) : 0,
        kick * 0.55
      );
      if (devilMaps) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
        const fireHue = 0.015 + pulse * 0.05;
        matAccentGlow.emissive.setHSL(fireHue, 0.96, 0.52);
        matAccentGlow.color.setHSL(fireHue + 0.03, 0.94, 0.66);
        matSkinHull.emissive.setHSL(fireHue, 0.96, 0.48 + pulse * 0.09);
        matSkinHull.emissiveIntensity = 1.35 + pulse * 0.3 + open * 0.85;
      } else if (waterMaps) {
        const wave = 0.5 + 0.5 * Math.sin(elapsed * 4.2);
        const aquaHue = 0.5 + wave * 0.07;
        matAccentGlow.emissive.setHSL(aquaHue, 0.94, 0.55);
        matAccentGlow.color.setHSL(aquaHue, 0.9, 0.72);
        matSkinHull.emissive.setHSL(aquaHue, 0.94, 0.5 + wave * 0.08);
        matSkinHull.emissiveIntensity = 1.35 + wave * 0.3 + open * 0.85;
      } else {
        const hue = (elapsed * (0.24 + open * 0.45)) % 1;
        matAccentGlow.emissive.setHSL(hue, 0.92, 0.56);
        matAccentGlow.color.setHSL((hue + 0.08) % 1, 0.9, 0.75);
        matSkinHull.emissive.setHSL((hue + 0.14) % 1, 0.95, 0.58);
        matSkinHull.emissiveIntensity = 1.3 + Math.sin(elapsed * 4.0) * 0.25 + open * 0.8;
      }
      customMaps.albedoMap.offset.x = (elapsed * (0.04 + open * 0.1)) % 1;
      customMaps.albedoMap.offset.y = (elapsed * (0.02 + open * 0.06)) % 1;
      customMaps.emissiveMap.offset.x = (elapsed * (0.085 + open * 0.18)) % 1;
      customMaps.emissiveMap.offset.y = (-elapsed * (0.04 + open * 0.09)) % 1;
      customMaps.roughnessMap.offset.copy(customMaps.albedoMap.offset);
    };
  } else if (!animateFn && customMaps) {
    animateFn = (elapsed: number, inspectAmount = 0, reloadProgress = 0, fireKick = 0) => {
      const kick = Math.max(0, Math.min(1, fireKick));
      const open = Math.max(
        Math.max(0, Math.min(1, inspectAmount)),
        reloadProgress > 0 ? Math.sin(reloadProgress * Math.PI) : 0,
        kick * 0.55
      );
      if (devilMaps) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
        const fireHue = 0.015 + pulse * 0.05;
        matAccentGlow.emissive.setHSL(fireHue, 0.96, 0.52);
        matAccentGlow.color.setHSL(fireHue + 0.03, 0.94, 0.66);
        matSkinHull.emissive.setHSL(fireHue, 0.96, 0.48 + pulse * 0.09);
        matSkinHull.emissiveIntensity = 1.35 + pulse * 0.3 + open * 0.85;
      } else if (waterMaps) {
        const wave = 0.5 + 0.5 * Math.sin(elapsed * 4.2);
        const aquaHue = 0.5 + wave * 0.07;
        matAccentGlow.emissive.setHSL(aquaHue, 0.94, 0.55);
        matAccentGlow.color.setHSL(aquaHue, 0.9, 0.72);
        matSkinHull.emissive.setHSL(aquaHue, 0.94, 0.5 + wave * 0.08);
        matSkinHull.emissiveIntensity = 1.35 + wave * 0.3 + open * 0.85;
      } else {
        const hue = (elapsed * (0.24 + open * 0.45)) % 1;
        matAccentGlow.emissive.setHSL(hue, 0.92, 0.56);
        matAccentGlow.color.setHSL((hue + 0.08) % 1, 0.9, 0.75);
        matSkinHull.emissive.setHSL((hue + 0.14) % 1, 0.95, 0.58);
        matSkinHull.emissiveIntensity = 1.3 + Math.sin(elapsed * 4.0) * 0.25 + open * 0.8;
      }
      customMaps.albedoMap.offset.x = (elapsed * (0.04 + open * 0.1)) % 1;
      customMaps.albedoMap.offset.y = (elapsed * (0.02 + open * 0.06)) % 1;
      customMaps.emissiveMap.offset.x = (elapsed * (0.085 + open * 0.18)) % 1;
      customMaps.emissiveMap.offset.y = (-elapsed * (0.04 + open * 0.09)) % 1;
      customMaps.roughnessMap.offset.copy(customMaps.albedoMap.offset);
    };
  }

  return {
    group,
    muzzleLocal: new THREE.Vector3(0, muzzleY, muzzleZ),
    flashHex: accentColorNum,
    animate: animateFn,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export interface WeaponRig {
  root: THREE.Group;
  setActiveWeapon: (id: WeaponId, skinId?: SkinId) => void;
  triggerFire: (isAds?: boolean) => void;
  triggerReloadStart: () => void;
  triggerReloadComplete: () => void;
  triggerInspect: () => void;
  isInspecting: () => boolean;
  update: (
    dt: number,
    elapsed: number,
    state: {
      speed: number;
      grounded: boolean;
      isSprinting: boolean;
      isSliding: boolean;
      wallRunSide: 'left' | 'right' | null;
      isAds: boolean;
      reloading: boolean;
      reloadProgress: number;
      swapProgress: number;
    }
  ) => void;
  getMuzzleWorldPosition: (out: THREE.Vector3) => THREE.Vector3;
  dispose: () => void;
}

export function createWeaponRig(): WeaponRig {
  const root = new THREE.Group();
  const holder = new THREE.Group();
  root.add(holder);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0.045, -0.52);
  holder.add(muzzleAnchor);

  const flashCoreGeo = new THREE.OctahedronGeometry(0.058, 0);
  const flashFinGeo = new THREE.PlaneGeometry(0.24, 0.082);
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfffbeb,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const flashCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.96,
  });
  const muzzleFlashMesh = new THREE.Group();
  const flashCoreMesh = new THREE.Mesh(flashCoreGeo, flashCoreMat);
  const flashFinA = new THREE.Mesh(flashFinGeo, flashMat);
  const flashFinB = new THREE.Mesh(flashFinGeo, flashMat);
  flashFinB.rotation.z = Math.PI / 3;
  const flashFinC = new THREE.Mesh(flashFinGeo, flashMat);
  flashFinC.rotation.z = (Math.PI * 2) / 3;
  const flashFinZ = new THREE.Mesh(flashFinGeo, flashMat);
  flashFinZ.rotation.y = Math.PI / 2;
  flashFinZ.position.z = -0.08;
  muzzleFlashMesh.add(flashCoreMesh, flashFinA, flashFinB, flashFinC, flashFinZ);
  muzzleFlashMesh.visible = false;
  muzzleAnchor.add(muzzleFlashMesh);

  // Dual Expanding Muzzle Shockwave Rings
  const muzzleRingGeo = new THREE.TorusGeometry(0.08, 0.012, 8, 22);
  const muzzleRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
  });
  const muzzleRingMesh = new THREE.Mesh(muzzleRingGeo, muzzleRingMat);
  muzzleRingMesh.visible = false;
  muzzleAnchor.add(muzzleRingMesh);

  const muzzleRingMat2 = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.88,
  });
  const muzzleRingMesh2 = new THREE.Mesh(muzzleRingGeo, muzzleRingMat2);
  muzzleRingMesh2.visible = false;
  muzzleAnchor.add(muzzleRingMesh2);

  // Zero-GC Pooled 3D Ejected Shell / Energy Casings
  const shellGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.036, 8);
  const fpShellPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    active: boolean;
    vel: THREE.Vector3;
    spin: THREE.Vector3;
    age: number;
    maxAge: number;
  }> = [];
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.95,
    });
    const mesh = new THREE.Mesh(shellGeo, mat);
    mesh.visible = false;
    root.add(mesh);
    fpShellPool.push({
      mesh,
      mat,
      active: false,
      vel: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      age: 0,
      maxAge: 0.48,
    });
  }
  let fpShellCursor = 0;

  // First-Person Armored Hands, Gauntlets & Dynamic Hand Effects
  const handDisposables: Array<{ dispose: () => void }> = [];
  const matFpArmor = new THREE.MeshStandardMaterial({
    color: 0x162032,
    roughness: 0.34,
    metalness: 0.72,
  });
  const matFpGlove = new THREE.MeshStandardMaterial({
    color: 0x0b101b,
    roughness: 0.78,
    metalness: 0.18,
  });
  const matFpCuffGlow = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
  });
  const matFpAdminAura = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  handDisposables.push(matFpArmor, matFpGlove, matFpCuffGlow, matFpAdminAura);

  const trackFpGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    handDisposables.push(g);
    return g;
  };

  // Right Trigger Forearm, Wrist Pivot & Articulated Gauntlet
  const rHandGroup = new THREE.Group();
  rHandGroup.position.set(0.015, -0.09, 0.18);
  holder.add(rHandGroup);
  const rWristPivot = new THREE.Group();
  rHandGroup.add(rWristPivot);
  const rGlove = new THREE.Mesh(trackFpGeo(new THREE.BoxGeometry(0.068, 0.08, 0.082)), matFpGlove);
  const rGuard = new THREE.Mesh(trackFpGeo(new THREE.BoxGeometry(0.074, 0.048, 0.052)), matFpArmor);
  rGuard.position.set(0.008, 0.012, -0.022);
  const rThumb = new THREE.Mesh(trackFpGeo(new THREE.BoxGeometry(0.022, 0.024, 0.056)), matFpGlove);
  rThumb.position.set(-0.036, 0.024, -0.038);
  rThumb.rotation.set(0.28, -0.25, 0.3);
  const rFingersGroup = new THREE.Group();
  rFingersGroup.position.set(0, -0.01, -0.042);
  for (let fi = 0; fi < 4; fi++) {
    const fSeg = new THREE.Mesh(trackFpGeo(new THREE.BoxGeometry(0.056, 0.014, 0.038)), matFpGlove);
    fSeg.position.set(-0.004, 0.02 - fi * 0.017, -0.012);
    fSeg.rotation.x = 0.35;
    rFingersGroup.add(fSeg);
  }
  const rForearm = new THREE.Mesh(trackFpGeo(new THREE.CylinderGeometry(0.044, 0.054, 0.28, 10)), matFpArmor);
  rForearm.rotation.x = Math.PI / 2 - 0.28;
  rForearm.position.set(0.045, -0.055, 0.15);
  const rForearmPlate = new THREE.Mesh(trackFpGeo(new THREE.BoxGeometry(0.062, 0.036, 0.18)), matFpArmor);
  rForearmPlate.rotation.x = -0.28;
  rForearmPlate.position.set(0.048, -0.018, 0.13);
  const rWristGlow = new THREE.Mesh(trackFpGeo(new THREE.TorusGeometry(0.05, 0.007, 8, 18)), matFpCuffGlow);
  rWristGlow.position.set(0.018, -0.018, 0.055);
  const rAdminHalo = new THREE.Mesh(trackFpGeo(new THREE.TorusGeometry(0.072, 0.008, 8, 22)), matFpAdminAura);
  rAdminHalo.position.set(0.015, -0.015, 0.05);
  rWristPivot.add(rGlove, rGuard, rThumb, rFingersGroup, rWristGlow, rAdminHalo);
  rHandGroup.add(rForearm, rForearmPlate);

  // Left Support Forend Hand, Wrist Pivot, Articulated Fingers & Held Mag (animates cleanly during reload/inspect)
  const lHandBasePos = new THREE.Vector3(-0.02, -0.036, -0.2);
  const lHandGroup = new THREE.Group();
  lHandGroup.position.copy(lHandBasePos);
  holder.add(lHandGroup);
  const lWristPivot = new THREE.Group();
  lHandGroup.add(lWristPivot);
  const lGlove = new THREE.Mesh(trackFpGeo(new THREE.BoxGeometry(0.078, 0.046, 0.092)), matFpGlove);
  const lGuard = new THREE.Mesh(trackFpGeo(new THREE.BoxGeometry(0.084, 0.036, 0.062)), matFpArmor);
  lGuard.position.set(-0.008, -0.012, 0.01);
  const lThumb = new THREE.Mesh(trackFpGeo(new THREE.BoxGeometry(0.022, 0.024, 0.058)), matFpGlove);
  lThumb.position.set(0.038, 0.02, -0.024);
  lThumb.rotation.set(0.24, 0.35, -0.25);
  const lFingersGroup = new THREE.Group();
  lFingersGroup.position.set(-0.002, 0.01, -0.046);
  for (let fi = 0; fi < 4; fi++) {
    const fBase = new THREE.Mesh(trackFpGeo(new THREE.BoxGeometry(0.014, 0.02, 0.044)), matFpGlove);
    fBase.position.set(-0.024 + fi * 0.016, 0.012, -0.016);
    fBase.rotation.x = -0.35;
    const fTip = new THREE.Mesh(trackFpGeo(new THREE.BoxGeometry(0.013, 0.016, 0.032)), matFpArmor);
    fTip.position.set(-0.024 + fi * 0.016, 0.022, -0.036);
    fTip.rotation.x = 0.28;
    lFingersGroup.add(fBase, fTip);
  }
  const matFpHeldMag = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.75,
  });
  handDisposables.push(matFpHeldMag);
  const lHeldMagMesh = new THREE.Mesh(trackFpGeo(new THREE.BoxGeometry(0.036, 0.135, 0.054)), matFpHeldMag);
  lHeldMagMesh.position.set(0.012, 0.058, -0.022);
  lHeldMagMesh.rotation.x = 0.18;
  lHeldMagMesh.visible = false;

  const lForearm = new THREE.Mesh(trackFpGeo(new THREE.CylinderGeometry(0.042, 0.052, 0.3, 10)), matFpArmor);
  lForearm.rotation.set(Math.PI / 2 - 0.24, 0, -0.45);
  lForearm.position.set(-0.09, -0.065, 0.14);
  const lForearmPlate = new THREE.Mesh(trackFpGeo(new THREE.BoxGeometry(0.06, 0.034, 0.19)), matFpArmor);
  lForearmPlate.rotation.set(-0.24, 0, -0.45);
  lForearmPlate.position.set(-0.088, -0.028, 0.125);
  const lWristGlow = new THREE.Mesh(trackFpGeo(new THREE.TorusGeometry(0.05, 0.0075, 8, 18)), matFpCuffGlow);
  lWristGlow.position.set(-0.032, -0.025, 0.058);
  const lAdminHalo = new THREE.Mesh(trackFpGeo(new THREE.TorusGeometry(0.074, 0.008, 8, 22)), matFpAdminAura);
  lAdminHalo.position.set(-0.032, -0.025, 0.055);
  const lAdminMoteA = new THREE.Mesh(trackFpGeo(new THREE.OctahedronGeometry(0.013, 0)), matFpAdminAura);
  const lAdminMoteB = new THREE.Mesh(trackFpGeo(new THREE.OctahedronGeometry(0.013, 0)), matFpAdminAura);
  lWristPivot.add(
    lGlove,
    lGuard,
    lThumb,
    lFingersGroup,
    lHeldMagMesh,
    lWristGlow,
    lAdminHalo,
    lAdminMoteA,
    lAdminMoteB
  );
  lHandGroup.add(lForearm, lForearmPlate);

  // First-Person 3D Reload Holographic FX Rig (rings, energy mag swap, conduit beam, siphon shards & lock-in burst)
  const matFpReloadOuter = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const matFpReloadInner = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const matFpReloadMag = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.92,
  });
  const matFpReloadBeam = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.55,
  });
  const matFpReloadBurst = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  handDisposables.push(
    matFpReloadOuter,
    matFpReloadInner,
    matFpReloadMag,
    matFpReloadBeam,
    matFpReloadBurst
  );

  const fpReloadRing = new THREE.Mesh(
    trackFpGeo(new THREE.TorusGeometry(0.145, 0.009, 8, 28)),
    matFpReloadOuter
  );
  fpReloadRing.position.set(0, -0.02, -0.08);
  fpReloadRing.visible = false;

  const fpReloadInnerRing = new THREE.Mesh(
    trackFpGeo(new THREE.TorusGeometry(0.095, 0.0065, 6, 22)),
    matFpReloadInner
  );
  fpReloadInnerRing.position.set(0, -0.02, -0.08);
  fpReloadInnerRing.visible = false;

  const fpReloadBeam = new THREE.Mesh(
    trackFpGeo(new THREE.CylinderGeometry(0.012, 0.032, 0.24, 10)),
    matFpReloadBeam
  );
  fpReloadBeam.position.set(-0.01, -0.14, -0.09);
  fpReloadBeam.visible = false;

  const fpReloadMagFx = new THREE.Mesh(
    trackFpGeo(new THREE.BoxGeometry(0.036, 0.11, 0.052)),
    matFpReloadMag
  );
  fpReloadMagFx.visible = false;

  const fpReloadShardA = new THREE.Mesh(
    trackFpGeo(new THREE.OctahedronGeometry(0.016, 0)),
    matFpReloadInner
  );
  const fpReloadShardB = new THREE.Mesh(
    trackFpGeo(new THREE.OctahedronGeometry(0.016, 0)),
    matFpReloadOuter
  );
  const fpReloadShardC = new THREE.Mesh(
    trackFpGeo(new THREE.OctahedronGeometry(0.014, 0)),
    matFpReloadMag
  );
  fpReloadShardA.visible = false;
  fpReloadShardB.visible = false;
  fpReloadShardC.visible = false;

  const fpReloadBurstRing = new THREE.Mesh(
    trackFpGeo(new THREE.TorusGeometry(0.11, 0.014, 8, 26)),
    matFpReloadBurst
  );
  fpReloadBurstRing.position.set(0, 0.01, -0.12);
  fpReloadBurstRing.visible = false;

  holder.add(
    fpReloadRing,
    fpReloadInnerRing,
    fpReloadBeam,
    fpReloadMagFx,
    fpReloadShardA,
    fpReloadShardB,
    fpReloadShardC,
    fpReloadBurstRing
  );

  let currentWeapon: WeaponId = 'pulse_smg';
  let currentSkin: SkinId = 'signature';
  let activeModel: BuiltWeaponMesh = buildWeaponMesh(currentWeapon, currentSkin);
  holder.add(activeModel.group);
  muzzleAnchor.position.copy(activeModel.muzzleLocal);
  flashMat.color.setHex(activeModel.flashHex);
  muzzleRingMat.color.setHex(activeModel.flashHex);

  let recoilZ = 0;
  let recoilPitch = 0;
  let recoilRoll = 0;
  // Physical 2nd-order damped spring recoil layer (instant snap + crisp mechanical settle)
  let springX = 0;
  let springY = 0;
  let springZ = 0;
  let springPitch = 0;
  let springYaw = 0;
  let springRoll = 0;
  let springVelX = 0;
  let springVelY = 0;
  let springVelZ = 0;
  let springVelPitch = 0;
  let springVelYaw = 0;
  let springVelRoll = 0;
  let recoilYawSign = 1;

  let flashTimer = 0;
  let ringTimer = 0;
  let ringDuration = 0.14;
  let handFlareTimer = 0;
  let reloadBurstTimer = 0;
  const reloadBurstDuration = 0.28;
  let midReloadBurstFired = false;
  let inspectTimer = 0;
  let inspectDuration = 2.7;

  // Damped transform values
  let curPosX = 0.24;
  let curPosY = -0.22;
  let curPosZ = -0.42;
  let curRotX = 0;
  let curRotY = 0;
  let curRotZ = 0;

  const isAdminTier = (wId: WeaponId) =>
    wId === 'prism_sniper' || wId === 'hellfire_shotgun' || wId === 'abyssal_rifle';

  const setActiveWeapon = (id: WeaponId, skinId: SkinId = 'signature') => {
    if (currentWeapon === id && currentSkin === skinId) return;
    holder.remove(activeModel.group);
    activeModel.dispose();

    currentWeapon = id;
    currentSkin = skinId;
    activeModel = buildWeaponMesh(id, skinId);
    holder.add(activeModel.group);
    muzzleAnchor.position.copy(activeModel.muzzleLocal);
    flashMat.color.setHex(activeModel.flashHex);
    muzzleRingMat.color.setHex(activeModel.flashHex);
    matFpCuffGlow.color.setHex(activeModel.flashHex);

    recoilZ = 0;
    recoilPitch = 0;
    recoilRoll = 0;
    springX = springY = springZ = 0;
    springPitch = springYaw = springRoll = 0;
    springVelX = springVelY = springVelZ = 0;
    springVelPitch = springVelYaw = springVelRoll = 0;
    inspectTimer = 0;
  };

  const triggerFire = (isAds = false) => {
    inspectTimer = 0;
    const wc = WEAPONS[currentWeapon].weaponClass;
    const adsScale = isAds ? 0.72 : 1.0;
    const kick =
      currentWeapon === 'prism_sniper' ||
      currentWeapon === 'hellfire_shotgun' ||
      wc === 'Sniper'
        ? 0.165
        : wc === 'Launcher'
          ? 0.155
          : wc === 'Shotgun'
            ? 0.145
            : currentWeapon === 'abyssal_rifle' || wc === 'Rifle'
              ? 0.09
              : 0.055;
    recoilZ = Math.min(0.22, recoilZ + kick);
    recoilPitch = Math.min(0.28, recoilPitch + kick * 1.45);
    recoilRoll = (Math.random() - 0.5) * kick * 1.15;

    // Alternating lateral snap + physical impulse on the viewmodel spring
    recoilYawSign = -recoilYawSign;
    const latJitter = (0.55 + Math.random() * 0.45) * recoilYawSign;
    springZ = Math.min(0.085, springZ + kick * 0.34 * adsScale);
    springY = Math.min(0.04, springY + kick * 0.11 * adsScale);
    springX = THREE.MathUtils.clamp(springX + latJitter * kick * 0.045 * adsScale, -0.022, 0.022);
    springPitch = Math.min(0.18, springPitch + kick * 0.58 * adsScale);
    springYaw = THREE.MathUtils.clamp(springYaw + latJitter * kick * 0.18 * adsScale, -0.08, 0.08);
    springRoll = THREE.MathUtils.clamp(springRoll + latJitter * kick * 0.42 * adsScale, -0.14, 0.14);

    springVelZ = Math.min(1.6, springVelZ + kick * 6.8 * adsScale);
    springVelY = Math.min(0.85, springVelY + kick * 2.5 * adsScale);
    springVelX += latJitter * kick * 1.4 * adsScale;
    springVelPitch = Math.min(3.2, springVelPitch + kick * 12.2 * adsScale);
    springVelYaw += latJitter * kick * 4.2 * adsScale;
    springVelRoll += latJitter * kick * 8.6 * adsScale;

    flashTimer =
      wc === 'Sniper' || isAdminTier(currentWeapon)
        ? 0.072
        : 0.052;
    ringDuration = isAdminTier(currentWeapon) ? 0.18 : 0.13;
    ringTimer = ringDuration;
    handFlareTimer = 0.18;

    muzzleFlashMesh.visible = true;
    muzzleFlashMesh.rotation.z = Math.random() * Math.PI * 2;
    muzzleRingMesh.visible = true;
    muzzleRingMesh.scale.setScalar(0.35);
    muzzleRingMesh2.visible = true;
    muzzleRingMesh2.scale.setScalar(0.22);

    if (currentWeapon === 'hellfire_shotgun' || currentSkin === 'infernal_devil') {
      flashMat.color.setHSL(Math.random() * 0.08, 0.98, 0.58);
      muzzleRingMat.color.setHex(0xef4444);
      muzzleRingMat2.color.setHex(0xfef08a);
    } else if (currentWeapon === 'abyssal_rifle' || currentSkin === 'abyssal_tide') {
      flashMat.color.setHSL(0.51 + Math.random() * 0.06, 0.96, 0.62);
      muzzleRingMat.color.setHex(0x22d3ee);
      muzzleRingMat2.color.setHex(0xe0f2fe);
    } else if (currentWeapon === 'prism_sniper' || currentSkin === 'singularity_prism') {
      const h = (performance.now() * 0.0018) % 1;
      flashMat.color.setHSL(h, 0.95, 0.65);
      muzzleRingMat.color.setHSL((h + 0.2) % 1, 0.95, 0.62);
      muzzleRingMat2.color.setHSL((h + 0.55) % 1, 0.95, 0.72);
    } else {
      flashMat.color.setHex(activeModel.flashHex);
      muzzleRingMat.color.setHex(activeModel.flashHex);
      muzzleRingMat2.color.setHex(0xffffff);
    }
    const s =
      (currentWeapon === 'hellfire_shotgun'
        ? 1.75
        : currentWeapon === 'prism_sniper'
          ? 1.55
          : currentWeapon === 'abyssal_rifle'
            ? 1.3
            : wc === 'Launcher'
              ? 1.45
              : wc === 'Shotgun'
                ? 1.25
                : wc === 'Sniper'
                  ? 1.3
                  : 0.92) +
      Math.random() * 0.65;
    muzzleFlashMesh.scale.set(s, s, s * 1.45);

    // Eject 3D shell / glowing energy casing rightward from the breech
    if (holder.visible) {
      const sh = fpShellPool[fpShellCursor];
      fpShellCursor = (fpShellCursor + 1) % fpShellPool.length;
      sh.active = true;
      sh.age = 0;
      sh.maxAge = 0.44;
      sh.mesh.visible = true;
      sh.mesh.position.set(curPosX + 0.055, curPosY + 0.032, curPosZ - 0.04);
      sh.mesh.rotation.set(Math.random() * 2, Math.random() * 2, Math.PI * 0.45);
      sh.vel.set(
        1.15 + Math.random() * 0.65,
        0.95 + Math.random() * 0.55,
        0.22 + Math.random() * 0.35
      );
      sh.spin.set(16 + Math.random() * 14, 14 + Math.random() * 14, 18 + Math.random() * 12);
      sh.mat.opacity = 0.95;
      if (currentWeapon === 'hellfire_shotgun') {
        sh.mat.color.setHex(0xf97316);
        sh.mesh.scale.set(1.35, 1.3, 1.35);
      } else if (currentWeapon === 'abyssal_rifle') {
        sh.mat.color.setHex(0x22d3ee);
        sh.mesh.scale.set(1.05, 1.1, 1.05);
      } else if (currentWeapon === 'prism_sniper') {
        sh.mat.color.setHex(0xe879f9);
        sh.mesh.scale.set(1.2, 1.35, 1.2);
      } else if (wc === 'Shotgun') {
        sh.mat.color.setHex(0xef4444);
        sh.mesh.scale.set(1.3, 1.25, 1.3);
      } else if (wc === 'Launcher') {
        sh.mat.color.setHex(0xfb923c);
        sh.mesh.scale.set(1.45, 1.35, 1.45);
      } else if (wc === 'Sniper') {
        sh.mat.color.setHex(0xfde047);
        sh.mesh.scale.set(1.05, 1.35, 1.05);
      } else {
        sh.mat.color.setHex(0xfbbf24);
        sh.mesh.scale.set(0.95, 0.95, 0.95);
      }
    }
  };

  const triggerReloadStart = () => {
    inspectTimer = 0;
    midReloadBurstFired = false;
    handFlareTimer = 0.22;
    reloadBurstTimer = reloadBurstDuration * 0.72;
    fpReloadBurstRing.visible = true;
    fpReloadBurstRing.scale.setScalar(0.5);
    matFpReloadBurst.color.setHex(
      currentWeapon === 'hellfire_shotgun'
        ? 0xef4444
        : currentWeapon === 'abyssal_rifle'
          ? 0x22d3ee
          : currentWeapon === 'prism_sniper'
            ? 0xe879f9
            : 0xfbbf24
    );
  };

  const triggerReloadComplete = () => {
    handFlareTimer = 0.28;
    recoilPitch = Math.max(recoilPitch, 0.055);
    recoilZ = Math.max(recoilZ, 0.038);
    reloadBurstTimer = reloadBurstDuration;
    fpReloadBurstRing.visible = true;
    fpReloadBurstRing.scale.setScalar(0.45);
    matFpReloadBurst.color.setHex(
      currentWeapon === 'hellfire_shotgun'
        ? 0xf97316
        : currentWeapon === 'abyssal_rifle'
          ? 0x38bdf8
          : currentWeapon === 'prism_sniper'
            ? 0xf472b6
            : activeModel.flashHex
    );
    ringDuration = isAdminTier(currentWeapon) ? 0.2 : 0.14;
    ringTimer = ringDuration;
    muzzleRingMesh.visible = true;
    muzzleRingMesh.scale.setScalar(0.3);
    muzzleRingMat.color.setHex(activeModel.flashHex);
  };

  const triggerInspect = () => {
    inspectDuration =
      currentWeapon === 'hellfire_shotgun'
        ? 4.7
        : isAdminTier(currentWeapon)
          ? 4.3
          : currentWeapon === 'viper_micro'
            ? 2.25
            : WEAPONS[currentWeapon].weaponClass === 'Sniper' ||
                WEAPONS[currentWeapon].weaponClass === 'Launcher'
              ? 3.1
              : 2.7;
    inspectTimer = inspectDuration;
  };

  const isInspecting = () => inspectTimer > 0;

  const update = (
    dt: number,
    elapsed: number,
    state: {
      speed: number;
      grounded: boolean;
      isSprinting: boolean;
      isSliding: boolean;
      wallRunSide: 'left' | 'right' | null;
      isAds: boolean;
      reloading: boolean;
      reloadProgress: number;
      swapProgress: number;
    }
  ) => {
    recoilZ = THREE.MathUtils.damp(recoilZ, 0, 18, dt);
    recoilPitch = THREE.MathUtils.damp(recoilPitch, 0, 16, dt);
    recoilRoll = THREE.MathUtils.damp(recoilRoll, 0, 16, dt);

    if (flashTimer > 0) {
      flashTimer -= dt;
      if (flashTimer <= 0) muzzleFlashMesh.visible = false;
    }
    if (ringTimer > 0) {
      ringTimer = Math.max(0, ringTimer - dt);
      const rp = 1 - ringTimer / ringDuration;
      const maxRingScale = isAdminTier(currentWeapon) ? 2.7 : 1.65;
      muzzleRingMesh.scale.setScalar(0.35 + rp * maxRingScale);
      muzzleRingMat.opacity = 0.88 * (1 - rp);
      muzzleRingMesh2.scale.setScalar(0.22 + rp * maxRingScale * 0.72);
      muzzleRingMat2.opacity = 0.92 * (1 - rp);
      if (ringTimer === 0) {
        muzzleRingMesh.visible = false;
        muzzleRingMesh2.visible = false;
      }
    }
    for (let si = 0; si < fpShellPool.length; si++) {
      const sh = fpShellPool[si];
      if (!sh.active) continue;
      sh.age += dt;
      if (sh.age >= sh.maxAge) {
        sh.active = false;
        sh.mesh.visible = false;
        continue;
      }
      sh.vel.y -= 9.5 * dt;
      sh.mesh.position.addScaledVector(sh.vel, dt);
      sh.mesh.rotation.x += sh.spin.x * dt;
      sh.mesh.rotation.y += sh.spin.y * dt;
      sh.mesh.rotation.z += sh.spin.z * dt;
      sh.mat.opacity = 0.95 * (1 - sh.age / sh.maxAge);
    }
    if (handFlareTimer > 0) {
      handFlareTimer = Math.max(0, handFlareTimer - dt);
    }
    if (reloadBurstTimer > 0) {
      reloadBurstTimer = Math.max(0, reloadBurstTimer - dt);
      const bp = 1 - reloadBurstTimer / reloadBurstDuration;
      fpReloadBurstRing.visible = true;
      fpReloadBurstRing.scale.setScalar(0.45 + bp * 2.1);
      fpReloadBurstRing.rotation.z = elapsed * 8.5;
      matFpReloadBurst.opacity = 0.92 * (1 - bp);
      if (reloadBurstTimer === 0) fpReloadBurstRing.visible = false;
    } else {
      fpReloadBurstRing.visible = false;
    }

    if (state.isAds || state.reloading || state.swapProgress < 0.95) {
      inspectTimer = 0;
    } else if (inspectTimer > 0) {
      inspectTimer = Math.max(0, inspectTimer - dt);
    }

    let targetX = state.isAds ? 0 : 0.24;
    let targetY = state.isAds ? -0.155 : -0.22;
    let targetZ = state.isAds ? -0.34 : -0.44;
    let targetRotX = 0;
    let targetRotY = state.isAds ? 0 : 0.03;
    let targetRotZ = 0;
    let inspectOpenAmount = 0;

    if (inspectTimer > 0) {
      const p = 1 - inspectTimer / inspectDuration; // 0 -> 1
      const env =
        Math.sin(Math.min(1, p / 0.14) * Math.PI * 0.5) *
        Math.sin(Math.min(1, (1 - p) / 0.16) * Math.PI * 0.5);
      const wClass = WEAPONS[currentWeapon].weaponClass;

      if (currentWeapon === 'hellfire_shotgun') {
        // Volcanic Lava Eruption Showcase: opens wide, tilts underside to reveal molten drum & core!
        inspectOpenAmount =
          THREE.MathUtils.smoothstep(p, 0.1, 0.26) * (1 - THREE.MathUtils.smoothstep(p, 0.8, 0.95));
        targetX = THREE.MathUtils.lerp(0.24, -0.01, env);
        targetY = THREE.MathUtils.lerp(-0.22, -0.085, env) + Math.sin(p * Math.PI * 4) * 0.011;
        targetZ = THREE.MathUtils.lerp(-0.44, -0.29, env);
        if (p < 0.36) {
          const t = THREE.MathUtils.smoothstep(p, 0.04, 0.34);
          targetRotY = THREE.MathUtils.lerp(0.03, 1.18, t);
          targetRotZ = THREE.MathUtils.lerp(0, -0.52, t);
          targetRotX = THREE.MathUtils.lerp(0, 0.26, t);
        } else if (p < 0.68) {
          const t = THREE.MathUtils.smoothstep(p, 0.36, 0.66);
          targetRotY = THREE.MathUtils.lerp(1.18, -0.98, t);
          targetRotZ = THREE.MathUtils.lerp(-0.52, 0.56, t);
          targetRotX = THREE.MathUtils.lerp(0.26, 0.18, t);
        } else {
          const t = THREE.MathUtils.smoothstep(p, 0.68, 0.98);
          targetRotY = THREE.MathUtils.lerp(-0.98, 0.03, t);
          targetRotZ = THREE.MathUtils.lerp(0.56, 0, t);
          targetRotX = THREE.MathUtils.lerp(0.18, 0, t);
        }
      } else if (currentWeapon === 'abyssal_rifle') {
        // Leviathan Hydro-Surge: fluid deep-sea undulation showing turbine & coral fins
        inspectOpenAmount =
          THREE.MathUtils.smoothstep(p, 0.12, 0.3) * (1 - THREE.MathUtils.smoothstep(p, 0.78, 0.94));
        targetX = THREE.MathUtils.lerp(0.24, 0.04, env) + Math.sin(p * Math.PI * 2) * 0.025;
        targetY = THREE.MathUtils.lerp(-0.22, -0.1, env) + Math.cos(p * Math.PI * 3) * 0.015;
        targetZ = THREE.MathUtils.lerp(-0.44, -0.32, env);
        targetRotY = 0.03 + Math.sin(p * Math.PI * 2) * 0.92;
        targetRotZ = -Math.sin(p * Math.PI * 2) * 0.38;
        targetRotX = Math.sin(p * Math.PI) * 0.16;
      } else if (currentWeapon === 'prism_sniper') {
        // Hyperprism Singularity: sharp crystalline angular showcase
        inspectOpenAmount =
          THREE.MathUtils.smoothstep(p, 0.12, 0.3) * (1 - THREE.MathUtils.smoothstep(p, 0.78, 0.94));
        targetX = THREE.MathUtils.lerp(0.24, 0.02, env);
        targetY = THREE.MathUtils.lerp(-0.22, -0.095, env) + Math.sin(p * Math.PI * 3) * 0.01;
        targetZ = THREE.MathUtils.lerp(-0.44, -0.31, env);
        if (p < 0.45) {
          const t = THREE.MathUtils.smoothstep(p, 0.04, 0.42);
          targetRotY = THREE.MathUtils.lerp(0.03, 1.05, t);
          targetRotZ = THREE.MathUtils.lerp(0, -0.36, t);
          targetRotX = THREE.MathUtils.lerp(0, 0.18, t);
        } else if (p < 0.78) {
          const t = THREE.MathUtils.smoothstep(p, 0.45, 0.74);
          targetRotY = THREE.MathUtils.lerp(1.05, -0.88, t);
          targetRotZ = THREE.MathUtils.lerp(-0.36, 0.34, t);
          targetRotX = THREE.MathUtils.lerp(0.18, -0.14, t);
        } else {
          const t = THREE.MathUtils.smoothstep(p, 0.78, 1.0);
          targetRotY = THREE.MathUtils.lerp(-0.88, 0.03, t);
          targetRotZ = THREE.MathUtils.lerp(0.34, 0, t);
          targetRotX = THREE.MathUtils.lerp(-0.14, 0, t);
        }
      } else if (currentWeapon === 'viper_micro') {
        // Viper Micro-9: Ultra-fast 360° wrist spin + quick sight flash
        inspectOpenAmount = env;
        targetX = THREE.MathUtils.lerp(0.24, 0.06, env);
        targetY = THREE.MathUtils.lerp(-0.22, -0.11, env) + Math.sin(p * Math.PI) * 0.04;
        targetZ = THREE.MathUtils.lerp(-0.44, -0.32, env);
        targetRotZ = THREE.MathUtils.smoothstep(p, 0.08, 0.78) * Math.PI * 2;
        targetRotY = 0.03 + Math.sin(p * Math.PI) * 0.65;
        targetRotX = Math.sin(p * Math.PI * 2) * 0.2;
      } else if (currentWeapon === 'ronin_rifle') {
        // Ronin Katana-Rifle: Diagonal katana slash flourish showcasing glowing under-blade
        inspectOpenAmount = env;
        targetX = THREE.MathUtils.lerp(0.24, 0.02, env);
        targetY = THREE.MathUtils.lerp(-0.22, -0.12, env);
        targetZ = THREE.MathUtils.lerp(-0.44, -0.31, env);
        if (p < 0.48) {
          const t = THREE.MathUtils.smoothstep(p, 0.05, 0.44);
          targetRotY = THREE.MathUtils.lerp(0.03, 1.12, t);
          targetRotZ = THREE.MathUtils.lerp(0, -0.64, t);
          targetRotX = THREE.MathUtils.lerp(0, -0.24, t);
        } else {
          const t = THREE.MathUtils.smoothstep(p, 0.48, 0.95);
          targetRotY = THREE.MathUtils.lerp(1.12, 0.03, t);
          targetRotZ = THREE.MathUtils.lerp(-0.64, 0, t);
          targetRotX = THREE.MathUtils.lerp(-0.24, 0, t);
        }
      } else if (currentWeapon === 'titan_double') {
        // Titan Break-Action Shotgun: pitches barrel forward & cants left to inspect twin open shells
        inspectOpenAmount = env;
        targetX = THREE.MathUtils.lerp(0.24, 0.08, env);
        targetY = THREE.MathUtils.lerp(-0.22, -0.13, env);
        targetZ = THREE.MathUtils.lerp(-0.44, -0.35, env);
        targetRotY = 0.03 + env * 0.78;
        targetRotZ = -env * 0.44;
        targetRotX = -env * 0.28;
      } else if (currentWeapon === 'hydra_auto_shot' || currentWeapon === 'nova_launcher') {
        // Rotary Drum Showcase: rolls underside toward camera so spinning drum shines
        inspectOpenAmount = env;
        targetX = THREE.MathUtils.lerp(0.24, 0.05, env);
        targetY = THREE.MathUtils.lerp(-0.22, -0.1, env);
        targetZ = THREE.MathUtils.lerp(-0.44, -0.33, env);
        targetRotY = 0.03 + Math.sin(p * Math.PI) * 0.85;
        targetRotZ = env * 0.72;
        targetRotX = env * 0.25;
      } else if (currentWeapon === 'scatter_shot') {
        // Tactical Pump Check: crisp pump-punch + side cant
        inspectOpenAmount = env;
        const punch = Math.abs(Math.sin(p * Math.PI * 2)) * 0.045 * env;
        targetX = THREE.MathUtils.lerp(0.24, 0.09, env);
        targetY = THREE.MathUtils.lerp(-0.22, -0.14, env);
        targetZ = THREE.MathUtils.lerp(-0.44, -0.34, env) - punch;
        targetRotY = 0.03 + env * 0.72;
        targetRotZ = -env * 0.28;
        targetRotX = punch * 2.2;
      } else if (
        currentWeapon === 'valkyrie_ar' ||
        currentWeapon === 'specter_dmr' ||
        currentWeapon === 'pulse_smg'
      ) {
        // Tactical Mag-Check Cant: lifts receiver high and rolls right to inspect dropping mag
        inspectOpenAmount = env;
        targetX = THREE.MathUtils.lerp(0.24, 0.06, env);
        targetY = THREE.MathUtils.lerp(-0.22, -0.1, env);
        targetZ = THREE.MathUtils.lerp(-0.44, -0.33, env);
        targetRotY = 0.03 + env * 0.56;
        targetRotZ = env * 0.62;
        targetRotX = env * 0.18;
      } else if (wClass === 'Sniper') {
        // Precision Sniper Inspection: long sweeping rail/bolt/bipod check
        inspectOpenAmount = env;
        targetX = THREE.MathUtils.lerp(0.24, 0.04, env);
        targetY = THREE.MathUtils.lerp(-0.22, -0.12, env);
        targetZ = THREE.MathUtils.lerp(-0.44, -0.31, env);
        if (p < 0.52) {
          const t = THREE.MathUtils.smoothstep(p, 0.05, 0.48);
          targetRotY = THREE.MathUtils.lerp(0.03, 0.96, t);
          targetRotZ = THREE.MathUtils.lerp(0, -0.26, t);
          targetRotX = THREE.MathUtils.lerp(0, 0.14, t);
        } else {
          const t = THREE.MathUtils.smoothstep(p, 0.52, 0.96);
          targetRotY = THREE.MathUtils.lerp(0.96, 0.03, t);
          targetRotZ = THREE.MathUtils.lerp(-0.26, 0, t);
          targetRotX = THREE.MathUtils.lerp(0.14, 0, t);
        }
      } else if (wClass === 'Launcher') {
        // Typhoon RPG Arming Roll
        inspectOpenAmount = env;
        targetX = THREE.MathUtils.lerp(0.24, 0.03, env);
        targetY = THREE.MathUtils.lerp(-0.22, -0.11, env);
        targetZ = THREE.MathUtils.lerp(-0.44, -0.34, env);
        targetRotY = 0.03 - env * 0.65;
        targetRotZ = env * 0.34;
        targetRotX = env * 0.22;
      } else if (wClass === 'Rifle') {
        // Rail Carbine / Apex Beam: dual-side rail/ring showcase
        inspectOpenAmount = env;
        targetX = THREE.MathUtils.lerp(0.24, 0.05, env);
        targetY = THREE.MathUtils.lerp(-0.22, -0.12, env);
        targetZ = THREE.MathUtils.lerp(-0.44, -0.32, env);
        if (p < 0.48) {
          const t = THREE.MathUtils.smoothstep(p, 0.05, 0.44);
          targetRotY = THREE.MathUtils.lerp(0.03, -0.84, t);
          targetRotZ = THREE.MathUtils.lerp(0, 0.36, t);
          targetRotX = THREE.MathUtils.lerp(0, 0.1, t);
        } else {
          const t = THREE.MathUtils.smoothstep(p, 0.48, 0.96);
          targetRotY = THREE.MathUtils.lerp(-0.84, 0.03, t);
          targetRotZ = THREE.MathUtils.lerp(0.36, 0, t);
          targetRotX = THREE.MathUtils.lerp(0.1, 0, t);
        }
      } else {
        // Tempest PDW / Inferno SMG / Zenith Burst / Frostbite SG: crisp angled showcase
        inspectOpenAmount = env;
        targetX = THREE.MathUtils.lerp(0.24, 0.08, env);
        targetY = THREE.MathUtils.lerp(-0.22, -0.13, env);
        targetZ = THREE.MathUtils.lerp(-0.44, -0.34, env);
        targetRotY = 0.03 + Math.sin(p * Math.PI) * 0.88;
        targetRotZ = -Math.sin(p * Math.PI * 2) * 0.34;
        targetRotX = Math.sin(p * Math.PI) * 0.12;
      }
    }

    if (state.grounded && state.speed > 0.8 && !state.isSliding && inspectTimer <= 0) {
      const bobFreq = state.isSprinting ? 13.5 : 9.2;
      const bobAmp = state.isAds ? 0.004 : state.isSprinting ? 0.018 : 0.01;
      targetX += Math.cos(elapsed * bobFreq * 0.5) * bobAmp;
      targetY += Math.abs(Math.sin(elapsed * bobFreq * 0.5)) * bobAmp * 1.1;
    } else if (inspectTimer <= 0 && !state.reloading) {
      // Subtle idle breathing figure-8 sway
      const idleAmp = state.isAds ? 0.0012 : 0.0032;
      targetX += Math.sin(elapsed * 1.45) * idleAmp;
      targetY += Math.cos(elapsed * 2.9) * idleAmp * 0.7;
    }

    if (state.isSprinting && !state.isAds && !state.isSliding && recoilZ < 0.02 && inspectTimer <= 0) {
      targetRotY = 0.26;
      targetRotX = -0.08;
      targetY -= 0.025;
    }

    if (state.isSliding && inspectTimer <= 0) {
      targetRotZ = 0.42;
      targetX -= 0.04;
      targetY -= 0.03;
    } else if (state.wallRunSide && !state.isAds && inspectTimer <= 0) {
      targetRotZ = state.wallRunSide === 'left' ? -0.22 : 0.22;
      targetY -= 0.015;
    }

    const isAdmin = isAdminTier(currentWeapon);
    const activeRel = state.reloading ? state.reloadProgress : 0;

    if (state.reloading) {
      const rp = state.reloadProgress;
      const wClass = WEAPONS[currentWeapon].weaponClass;
      const env = Math.sin(rp * Math.PI);
      const ejectDrop = rp < 0.38 ? THREE.MathUtils.smoothstep(rp, 0.04, 0.34) : 1 - THREE.MathUtils.smoothstep(rp, 0.38, 0.68);
      const slap = rp > 0.56 && rp < 0.78 ? Math.sin(((rp - 0.56) / 0.22) * Math.PI) : 0;
      const boltKick = rp > 0.75 && rp < 0.96 ? Math.sin(((rp - 0.75) / 0.21) * Math.PI) : 0;

      if (currentWeapon === 'hellfire_shotgun') {
        // Volcanic Over-Under Cant: showcases furnace opening, molten drum ejection, and brutal bolt slam
        targetX = 0.24 - env * 0.12 + boltKick * 0.025;
        targetY = -0.22 + env * 0.06 - ejectDrop * 0.075 + slap * 0.055;
        targetZ = -0.44 + env * 0.08 + boltKick * 0.05;
        targetRotY = 0.03 + env * 0.48 - boltKick * 0.14;
        targetRotZ = env * 0.62 - boltKick * 0.18;
        targetRotX = -ejectDrop * 0.28 + slap * 0.22 - boltKick * 0.16;
      } else if (currentWeapon === 'prism_sniper') {
        // Hyperprism Core Convergence: angular phase cant revealing open reactor & rail-bolt snap
        targetX = 0.24 - env * 0.11;
        targetY = -0.22 + env * 0.055 - ejectDrop * 0.07 + slap * 0.05;
        targetZ = -0.44 + env * 0.07 + boltKick * 0.045;
        targetRotY = 0.03 + (rp < 0.5 ? env * 0.44 : env * 0.28) - boltKick * 0.18;
        targetRotZ = env * 0.52 - boltKick * 0.22;
        targetRotX = -ejectDrop * 0.24 + slap * 0.2 - boltKick * 0.14;
      } else if (currentWeapon === 'abyssal_rifle') {
        // Leviathan Hydro-Surge Roll: fluid marine cant exposing glowing hydro-turbine & bolt snap
        targetX = 0.24 - env * 0.1 + Math.sin(rp * Math.PI * 2) * 0.018;
        targetY = -0.22 + env * 0.05 - ejectDrop * 0.068 + slap * 0.048;
        targetZ = -0.44 + env * 0.07 + boltKick * 0.04;
        targetRotY = 0.03 + env * 0.4 - boltKick * 0.15;
        targetRotZ = env * 0.48 - boltKick * 0.18;
        targetRotX = -ejectDrop * 0.24 + slap * 0.18 - boltKick * 0.12;
      } else if (currentWeapon === 'titan_double') {
        // Break-Action Tip-Forward Shell Eject & Snap-Shut
        targetX = 0.24 - env * 0.07;
        targetY = -0.22 - env * 0.06 + boltKick * 0.04;
        targetZ = -0.44 + env * 0.04;
        targetRotY = 0.03 + env * 0.34;
        targetRotZ = env * 0.32;
        targetRotX = -env * 0.36 + boltKick * 0.24;
      } else if (wClass === 'Sniper' || wClass === 'Shotgun' || wClass === 'Launcher') {
        // Heavy Tactical Cant + Aggressive Bolt / Pump / Drum Slap
        targetX = 0.24 - env * 0.075;
        targetY = -0.22 - ejectDrop * 0.11 + slap * 0.055;
        targetZ = -0.44 + env * 0.04 + boltKick * 0.045;
        targetRotY = 0.03 + env * 0.32;
        targetRotZ = env * 0.44 - boltKick * 0.18;
        targetRotX = -ejectDrop * 0.32 + slap * 0.22 - boltKick * 0.14;
      } else {
        // Agile SMG / Rifle Mag-Tilt & Quick Charging-Handle Slap
        targetX = 0.24 - env * 0.06;
        targetY = -0.22 - ejectDrop * 0.095 + slap * 0.048;
        targetZ = -0.44 + env * 0.035 + boltKick * 0.035;
        targetRotY = 0.03 + env * 0.28;
        targetRotZ = env * 0.42 - boltKick * 0.15;
        targetRotX = -ejectDrop * 0.3 + slap * 0.18 - boltKick * 0.1;
      }

      // Mid-reload core/magazine lock burst pulse + physical hand-slam weapon bump!
      if (!midReloadBurstFired && rp >= 0.68) {
        midReloadBurstFired = true;
        handFlareTimer = Math.max(handFlareTimer, 0.24);
        reloadBurstTimer = reloadBurstDuration * (isAdmin ? 0.95 : 0.72);
        fpReloadBurstRing.visible = true;
        fpReloadBurstRing.scale.setScalar(0.38);
        springVelY += isAdmin ? 0.24 : 0.18;
        springVelPitch += isAdmin ? 0.55 : 0.4;
        springVelRoll -= 0.35;
      }
    }

    if (state.swapProgress < 1) {
      const drop = (1 - state.swapProgress) * 0.24;
      targetY -= drop;
      targetRotX -= (1 - state.swapProgress) * 0.6;
    }

    targetZ += recoilZ;
    targetRotX += recoilPitch;
    targetRotZ += recoilRoll;

    // Step 2nd-order damped recoil spring with sub-steps for crisp punch + natural settle
    const sdt = Math.min(0.035, dt);
    const kPos = 310;
    const cPos = 24;
    const kRot = 290;
    const cRot = 22;

    springVelX += (-kPos * springX - cPos * springVelX) * sdt;
    springX += springVelX * sdt;
    springVelY += (-kPos * springY - cPos * springVelY) * sdt;
    springY += springVelY * sdt;
    springVelZ += (-kPos * springZ - cPos * springVelZ) * sdt;
    springZ += springVelZ * sdt;

    springVelPitch += (-kRot * springPitch - cRot * springVelPitch) * sdt;
    springPitch += springVelPitch * sdt;
    springVelYaw += (-kRot * springYaw - cRot * springVelYaw) * sdt;
    springYaw += springVelYaw * sdt;
    springVelRoll += (-kRot * springRoll - cRot * springVelRoll) * sdt;
    springRoll += springVelRoll * sdt;

    const dampLambda =
      state.reloading ? 20 : inspectTimer > 0 ? 11 : state.isAds ? 22 : 16;
    curPosX = THREE.MathUtils.damp(curPosX, targetX, dampLambda, dt);
    curPosY = THREE.MathUtils.damp(curPosY, targetY, dampLambda, dt);
    curPosZ = THREE.MathUtils.damp(curPosZ, targetZ, dampLambda, dt);
    curRotX = THREE.MathUtils.damp(curRotX, targetRotX, dampLambda, dt);
    curRotY = THREE.MathUtils.damp(curRotY, targetRotY, dampLambda, dt);
    curRotZ = THREE.MathUtils.damp(curRotZ, targetRotZ, dampLambda, dt);

    const fireKick = Math.min(1, springZ * 10.5 + recoilZ * 4.5);
    activeModel.animate?.(elapsed, inspectOpenAmount, activeRel, fireKick);

    // Animate First-Person Left/Right Hands + Reload Energy Conduit, Mag Swap & Admin Wrist Effects
    const flare = handFlareTimer / 0.18;
    if (state.reloading) {
      const rp = state.reloadProgress;
      const env = Math.sin(rp * Math.PI);
      const releasePulse = rp < 0.22 ? Math.sin((rp / 0.22) * Math.PI) : 0;
      const drop = rp < 0.44
        ? THREE.MathUtils.smoothstep(rp, 0.04, 0.36)
        : 1 - THREE.MathUtils.smoothstep(rp, 0.44, 0.7);
      const magRetrieve = rp > 0.36 && rp < 0.7 ? Math.sin(((rp - 0.36) / 0.34) * Math.PI) : 0;
      const slap = rp > 0.54 && rp < 0.76 ? Math.sin(((rp - 0.54) / 0.22) * Math.PI) : 0;
      const rackReach = rp > 0.74 && rp < 0.96 ? Math.sin(((rp - 0.74) / 0.22) * Math.PI) : 0;
      const rackPullBack = rp > 0.8 && rp < 0.95 ? Math.sin(((rp - 0.8) / 0.15) * Math.PI) : 0;
      const lockBurst = rp > 0.66 && rp < 0.92 ? Math.sin(((rp - 0.66) / 0.26) * Math.PI) : 0;

      // Multi-stage left hand choreography:
      // 1) Release forend -> slide to magwell; 2) Pull spent mag down & flick wrist;
      // 3) Drive fresh mag upward into receiver; 4) Sweep up to rack charging handle / channel Admin core!
      const handTargetX =
        lHandBasePos.x +
        0.056 * drop -
        0.04 * magRetrieve -
        0.052 * rackReach +
        (isAdmin ? Math.sin(rp * Math.PI * 3) * 0.015 : 0);
      const handTargetY =
        lHandBasePos.y -
        0.21 * drop -
        0.05 * magRetrieve +
        0.088 * slap +
        0.072 * rackReach;
      const handTargetZ =
        lHandBasePos.z +
        0.155 * drop +
        0.05 * magRetrieve +
        0.095 * rackReach +
        0.09 * rackPullBack;

      lHandGroup.position.set(handTargetX, handTargetY, handTargetZ);
      lHandGroup.rotation.set(
        0.48 * drop - 0.38 * slap + 0.22 * rackReach,
        0.34 * drop - 0.26 * rackReach,
        -0.32 * drop + 0.24 * rackReach
      );

      // Articulated left wrist twist, thumb press & finger grip curl/open
      lWristPivot.rotation.set(
        0.28 * magRetrieve - 0.32 * slap + 0.18 * rackPullBack,
        0.42 * drop - 0.35 * rackReach + (isAdmin ? env * 0.45 : 0),
        -0.58 * magRetrieve + 0.62 * rackReach
      );
      const fingerGrip =
        releasePulse * -0.55 + (rp > 0.12 && rp < 0.72 ? 0.32 : 0) - rackReach * 0.48;
      lFingersGroup.rotation.x = fingerGrip;
      lThumb.rotation.set(0.24 - releasePulse * 0.4, 0.35, -0.25 - rackReach * 0.35);

      // Visible held magazine inside left hand during extraction (0.14..0.44) & fresh insertion (0.44..0.73)
      lHeldMagMesh.visible = rp >= 0.13 && rp <= 0.73;
      if (lHeldMagMesh.visible) {
        if (rp < 0.44) {
          matFpHeldMag.color.setHex(0x1e293b);
          matFpHeldMag.emissive.setHex(0x64748b);
          matFpHeldMag.emissiveIntensity = 0.25;
        } else {
          matFpHeldMag.color.setHex(0x0f172a);
          matFpHeldMag.emissive.setHex(activeModel.flashHex);
          matFpHeldMag.emissiveIntensity = 1.25 + slap * 0.9;
        }
      }

      // Right trigger hand: thumb hits mag release early, wrist counter-tilts for mag slap & bolt rack!
      rHandGroup.rotation.set(
        -0.1 * slap + 0.08 * rackPullBack,
        0.08 * env - 0.06 * rackReach,
        -0.12 * drop + 0.1 * rackReach
      );
      rWristPivot.rotation.set(-0.08 * releasePulse - 0.12 * slap, 0, -0.14 * env + 0.12 * rackReach);
      rThumb.rotation.set(0.28 + releasePulse * 0.55, -0.25 - releasePulse * 0.45, 0.3 - releasePulse * 0.55);
      rFingersGroup.rotation.x = releasePulse * -0.22 + slap * 0.15;

      // Color reload holo-effects to match active weapon theme
      if (currentWeapon === 'hellfire_shotgun' || currentSkin === 'infernal_devil') {
        matFpReloadOuter.color.setHex(0xef4444);
        matFpReloadInner.color.setHex(0xfbbf24);
        matFpReloadMag.color.setHex(0xf97316);
        matFpReloadBeam.color.setHex(0xef4444);
      } else if (currentWeapon === 'abyssal_rifle' || currentSkin === 'abyssal_tide') {
        matFpReloadOuter.color.setHex(0x06b6d4);
        matFpReloadInner.color.setHex(0x7dd3fc);
        matFpReloadMag.color.setHex(0x22d3ee);
        matFpReloadBeam.color.setHex(0x38bdf8);
      } else if (currentWeapon === 'prism_sniper' || currentSkin === 'singularity_prism') {
        const h = (elapsed * 0.9) % 1;
        matFpReloadOuter.color.setHSL(h, 0.96, 0.62);
        matFpReloadInner.color.setHSL((h + 0.35) % 1, 0.96, 0.64);
        matFpReloadMag.color.setHSL((h + 0.65) % 1, 0.96, 0.62);
        matFpReloadBeam.color.setHSL((h + 0.18) % 1, 0.95, 0.6);
      } else {
        matFpReloadOuter.color.setHex(activeModel.flashHex);
        matFpReloadInner.color.setHex(rp > 0.68 ? 0x34d399 : 0xfbbf24);
        matFpReloadMag.color.setHex(activeModel.flashHex);
        matFpReloadBeam.color.setHex(activeModel.flashHex);
      }

      // Dual counter-rotating holo rings around receiver (amplified on Admin weapons)
      const adminAmp = isAdmin ? 1.32 : 1.0;
      fpReloadRing.visible = true;
      fpReloadRing.rotation.z = elapsed * (isAdmin ? 9.2 : 6.8);
      fpReloadRing.rotation.x = Math.sin(elapsed * 4.2) * 0.45;
      fpReloadRing.scale.setScalar((0.62 + env * 0.55 + lockBurst * 0.52) * adminAmp);
      matFpReloadOuter.opacity = Math.min(1, 0.52 + env * 0.44);

      fpReloadInnerRing.visible = true;
      fpReloadInnerRing.rotation.z = -elapsed * (isAdmin ? 12.6 : 9.4);
      fpReloadInnerRing.rotation.y = Math.cos(elapsed * 5.0) * 0.55;
      fpReloadInnerRing.scale.setScalar((0.55 + env * 0.48 + lockBurst * 0.55) * adminAmp);
      matFpReloadInner.opacity = Math.min(1, 0.56 + env * 0.42);

      // Energy transfer beam connecting left hand up to magwell
      fpReloadBeam.visible = true;
      fpReloadBeam.scale.set(
        (0.75 + lockBurst * 0.95) * adminAmp,
        (0.4 + env * 0.85) * adminAmp,
        (0.75 + lockBurst * 0.95) * adminAmp
      );
      fpReloadBeam.rotation.y = elapsed * 8.0;
      matFpReloadBeam.opacity = Math.min(0.9, 0.25 + env * 0.45 + lockBurst * 0.28);

      // Glowing energy mag ejects down (0..0.44) then fresh mag surges up and slaps in (0.44..0.90)
      fpReloadMagFx.visible = rp < 0.9;
      if (rp < 0.42) {
        const ejectT = rp / 0.42;
        fpReloadMagFx.position.set(0, -0.05 - ejectT * 0.25, -0.08 + ejectT * 0.04);
        fpReloadMagFx.rotation.set(ejectT * 0.95, elapsed * 5.5, ejectT * 0.45);
        fpReloadMagFx.scale.setScalar(1 - ejectT * 0.35);
      } else {
        const insertT = Math.min(1, (rp - 0.42) / 0.36);
        const eased = 1 - Math.pow(1 - insertT, 2.2);
        fpReloadMagFx.position.set(
          THREE.MathUtils.lerp(-0.025, 0, eased),
          THREE.MathUtils.lerp(-0.27, -0.045, eased),
          THREE.MathUtils.lerp(-0.04, -0.08, eased)
        );
        fpReloadMagFx.rotation.set((1 - eased) * 0.42, 0, 0);
        fpReloadMagFx.scale.setScalar((0.85 + eased * 0.26 + lockBurst * 0.34) * (isAdmin ? 1.15 : 1));
      }

      // 3 Orbiting energy siphon shards converging sharply into chamber as reload completes
      const shardR = (0.175 * (1 - rp * 0.68) + 0.028) * (isAdmin ? 1.18 : 1);
      const baseAng = elapsed * (isAdmin ? 12.2 : 9.0);
      fpReloadShardA.visible = true;
      fpReloadShardB.visible = true;
      fpReloadShardC.visible = true;
      fpReloadShardA.position.set(
        Math.cos(baseAng) * shardR,
        -0.02 + Math.sin(baseAng * 1.3) * 0.06,
        -0.08 + Math.sin(baseAng) * shardR
      );
      fpReloadShardB.position.set(
        Math.cos(baseAng + (Math.PI * 2) / 3) * shardR,
        -0.02 + Math.sin(baseAng * 1.3 + 2.1) * 0.06,
        -0.08 + Math.sin(baseAng + (Math.PI * 2) / 3) * shardR
      );
      fpReloadShardC.position.set(
        Math.cos(baseAng + (Math.PI * 4) / 3) * shardR,
        -0.02 + Math.sin(baseAng * 1.3 + 4.2) * 0.06,
        -0.08 + Math.sin(baseAng + (Math.PI * 4) / 3) * shardR
      );
      fpReloadShardA.rotation.set(elapsed * 7, elapsed * 5, 0);
      fpReloadShardB.rotation.set(-elapsed * 6, elapsed * 7, 0);
      fpReloadShardC.rotation.set(elapsed * 5, -elapsed * 8, 0);
      const shardS = (0.78 + lockBurst * 0.78) * (isAdmin ? 1.25 : 1);
      fpReloadShardA.scale.setScalar(shardS);
      fpReloadShardB.scale.setScalar(shardS);
      fpReloadShardC.scale.setScalar(shardS);
    } else {
      lHeldMagMesh.visible = false;
      fpReloadRing.visible = false;
      fpReloadInnerRing.visible = false;
      fpReloadBeam.visible = false;
      fpReloadMagFx.visible = false;
      fpReloadShardA.visible = false;
      fpReloadShardB.visible = false;
      fpReloadShardC.visible = false;
      rHandGroup.rotation.set(springPitch * 0.38, 0, -springRoll * 0.25);
      rWristPivot.rotation.set(0, 0, 0);
      rThumb.rotation.set(0.28, -0.25, 0.3);
      rFingersGroup.rotation.x = fireKick * 0.18;
      lWristPivot.rotation.set(0, 0, 0);
      lFingersGroup.rotation.x = 0;
      lThumb.rotation.set(0.24, 0.35, -0.25);

      if (inspectOpenAmount > 0.01) {
        lHandGroup.position.set(
          lHandBasePos.x - 0.06 * inspectOpenAmount,
          lHandBasePos.y - 0.12 * inspectOpenAmount,
          lHandBasePos.z + 0.04 * inspectOpenAmount
        );
        lHandGroup.rotation.set(0.3 * inspectOpenAmount, 0, -0.2 * inspectOpenAmount);
        lWristPivot.rotation.set(0, 0.25 * inspectOpenAmount, -0.35 * inspectOpenAmount);
        lFingersGroup.rotation.x = -0.35 * inspectOpenAmount;
      } else {
        lHandGroup.position.lerp(lHandBasePos, Math.min(1, dt * 16));
        lHandGroup.position.z += springZ * 0.25;
        lHandGroup.rotation.set(springPitch * 0.28, 0, springRoll * 0.3);
      }
    }

    const wristScale = 1 + Math.min(1.4, flare) * 0.45 + (state.reloading ? 0.36 : 0);
    rWristGlow.scale.setScalar(wristScale);
    lWristGlow.scale.setScalar(wristScale);
    matFpCuffGlow.opacity = Math.min(1, 0.68 + flare * 0.32 + (state.reloading ? 0.2 : 0));

    rAdminHalo.visible = isAdmin;
    lAdminHalo.visible = isAdmin;
    lAdminMoteA.visible = isAdmin;
    lAdminMoteB.visible = isAdmin;
    if (isAdmin) {
      if (currentWeapon === 'hellfire_shotgun') {
        const p = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
        matFpAdminAura.color.setHSL(0.01 + p * 0.055, 0.98, 0.56);
        matFpCuffGlow.color.setHex(0xef4444);
      } else if (currentWeapon === 'abyssal_rifle') {
        const p = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
        matFpAdminAura.color.setHSL(0.51 + p * 0.06, 0.96, 0.58);
        matFpCuffGlow.color.setHex(0x22d3ee);
      } else {
        const h = (elapsed * 0.35) % 1;
        matFpAdminAura.color.setHSL(h, 0.95, 0.62);
        matFpCuffGlow.color.setHSL((h + 0.18) % 1, 0.92, 0.6);
      }
      const haloScale =
        1 + Math.min(1.3, flare) * 0.5 + inspectOpenAmount * 0.28 + (state.reloading ? 0.44 : 0);
      rAdminHalo.scale.setScalar(haloScale);
      rAdminHalo.rotation.z = elapsed * (state.reloading ? 7.5 : 3.8);
      rAdminHalo.rotation.x = Math.sin(elapsed * 2.2) * 0.35;
      lAdminHalo.scale.setScalar(haloScale);
      lAdminHalo.rotation.z = -elapsed * (state.reloading ? 8.2 : 4.2);
      lAdminHalo.rotation.y = Math.cos(elapsed * 2.4) * 0.35;

      const moteAng = elapsed * (state.reloading ? 9.5 : 4.6);
      lAdminMoteA.position.set(
        -0.032 + Math.cos(moteAng) * 0.075,
        -0.025 + Math.sin(moteAng) * 0.075,
        0.055
      );
      lAdminMoteB.position.set(
        -0.032 + Math.cos(moteAng + Math.PI) * 0.075,
        -0.025 + Math.sin(moteAng + Math.PI) * 0.075,
        0.055
      );
      lAdminMoteA.rotation.y = elapsed * 5;
      lAdminMoteB.rotation.x = elapsed * 5;
    }

    // Hide viewmodel when scoped in with any Sniper, Rifle, or Admin Prestige weapon so the optic reticle stays crystal clear
    const isScoped =
      currentWeapon === 'prism_sniper' ||
      currentWeapon === 'hellfire_shotgun' ||
      currentWeapon === 'abyssal_rifle' ||
      WEAPONS[currentWeapon].weaponClass === 'Sniper' ||
      WEAPONS[currentWeapon].weaponClass === 'Rifle';
    if (isScoped && state.isAds && !state.reloading) {
      holder.visible = false;
    } else {
      holder.visible = true;
    }

    holder.position.set(curPosX + springX, curPosY + springY, curPosZ + springZ);
    holder.rotation.set(curRotX + springPitch, curRotY + springYaw, curRotZ + springRoll);
  };

  const getMuzzleWorldPosition = (out: THREE.Vector3) => {
    muzzleAnchor.getWorldPosition(out);
    return out;
  };

  const dispose = () => {
    activeModel.dispose();
    flashCoreGeo.dispose();
    flashFinGeo.dispose();
    flashCoreMat.dispose();
    flashMat.dispose();
    muzzleRingGeo.dispose();
    muzzleRingMat.dispose();
    muzzleRingMat2.dispose();
    shellGeo.dispose();
    for (const sh of fpShellPool) {
      sh.mat.dispose();
    }
    handDisposables.forEach((d) => d.dispose());
  };

  return {
    root,
    setActiveWeapon,
    triggerFire,
    triggerReloadStart,
    triggerReloadComplete,
    triggerInspect,
    isInspecting,
    update,
    getMuzzleWorldPosition,
    dispose,
  };
}
