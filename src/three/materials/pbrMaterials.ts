import * as THREE from 'three';
import type { MaterialId } from '../../data/catalog';

export type ExtendedMaterialKey =
  | MaterialId
  | 'gurjan-ply'
  | 'moradabad-brass'
  | 'deccan-steel'
  | 'brushed-alu'
  | 'kerala-coir'
  | 'kala-cotton'
  | 'nilgiri-cork'
  | 'frosted-quartz'
  | 'bhadohi-wool';

const materialCache = new Map<string, THREE.Material>();

function hashNoise(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function createWoodTextures(
  baseRgb: [number, number, number],
  darkRgb: [number, number, number],
  grainScale = 1
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  const img = ctx.createImageData(size, size);
  const bimg = bctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 8 * grainScale;
      const ny = (y / size) * 1.6 * grainScale;
      const wave =
        Math.sin(nx * 3.4 + Math.sin(ny * 5.2) * 1.7) * 0.5 +
        Math.sin(nx * 9.5 + ny * 2.3) * 0.25 +
        (hashNoise(x * 0.5, y * 0.08) - 0.5) * 0.25;
      const t = Math.max(0, Math.min(1, wave * 0.5 + 0.5));
      const pore = hashNoise(x * 0.9, y * 0.15) > 0.94 ? 0.18 : 0;

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(
        (baseRgb[0] * t + darkRgb[0] * (1 - t)) * (1 - pore)
      );
      img.data[idx + 1] = Math.round(
        (baseRgb[1] * t + darkRgb[1] * (1 - t)) * (1 - pore)
      );
      img.data[idx + 2] = Math.round(
        (baseRgb[2] * t + darkRgb[2] * (1 - t)) * (1 - pore)
      );
      img.data[idx + 3] = 255;

      const bVal = Math.round(135 + wave * 50 - pore * 110);
      bimg.data[idx] = bVal;
      bimg.data[idx + 1] = bVal;
      bimg.data[idx + 2] = bVal;
      bimg.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bimg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}

function createGurjanPlyTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const plies = 21;
  const plyH = size / plies;
  for (let i = 0; i < plies; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#B78A56' : '#7A512D';
    ctx.fillRect(0, i * plyH, size, plyH);
    ctx.fillStyle = 'rgba(35,20,10,0.22)';
    ctx.fillRect(0, i * plyH, size, 1.1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMarbleTexture(
  bgHex: string,
  veinRgba: string,
  secondaryRgba: string
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 22; i++) {
    ctx.beginPath();
    let x = (i / 22) * size + (hashNoise(i, 1) - 0.5) * 40;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < size) {
      y += 24;
      x += Math.sin(y * 0.025 + i) * 14 + (hashNoise(x, y) - 0.5) * 16;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 3 === 0 ? secondaryRgba : veinRgba;
    ctx.lineWidth = i % 4 === 0 ? 2.4 : 1.1;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createPebbleBumpTexture(scale = 1): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cell =
        Math.sin(x * 0.45 * scale) * Math.cos(y * 0.45 * scale) * 0.4 +
        hashNoise(Math.floor(x * 0.5), Math.floor(y * 0.5)) * 0.6;
      const v = Math.round(115 + cell * 85);
      const idx = (y * size + x) * 4;
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function createMalabarCaneTextures(): {
  map: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
} {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const actx = aCanvas.getContext('2d')!;

  // Alpha background = black (perforated hole), white = solid rattan strand
  actx.fillStyle = '#000000';
  actx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#8F6F42';
  ctx.fillRect(0, 0, size, size);

  const step = 32;
  const drawStrand = (x1: number, y1: number, x2: number, y2: number, w: number, shade: string) => {
    ctx.strokeStyle = shade;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    actx.strokeStyle = '#FFFFFF';
    actx.lineWidth = w;
    actx.beginPath();
    actx.moveTo(x1, y1);
    actx.lineTo(x2, y2);
    actx.stroke();
  };

  // Horizontal & vertical cane strips
  for (let p = 0; p <= size; p += step) {
    drawStrand(0, p, size, p, 7.5, '#CBB07C');
    drawStrand(p, 0, p, size, 7.5, '#D4BA86');
  }
  // Diagonal octagonal Viennese/Malabar weave strands
  for (let p = -size; p <= size * 2; p += step) {
    drawStrand(p, 0, p + size, size, 5.2, '#BC9E69');
    drawStrand(p, size, p + size, 0, 5.2, '#DFC694');
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(7, 8);
  map.colorSpace = THREE.SRGBColorSpace;

  const alphaMap = new THREE.CanvasTexture(aCanvas);
  alphaMap.wrapS = alphaMap.wrapT = THREE.RepeatWrapping;
  alphaMap.repeat.set(7, 8);

  return { map, alphaMap };
}

export function getPbrMaterial(
  key: ExtendedMaterialKey,
  uvRepeat: [number, number] = [1, 1]
): THREE.Material {
  const cacheKey = `${key}:${uvRepeat[0].toFixed(2)}x${uvRepeat[1].toFixed(2)}`;
  const existing = materialCache.get(cacheKey);
  if (existing) return existing;

  let mat: THREE.Material;

  switch (key) {
    case 'cp-teak': {
      const { map, bumpMap } = createWoodTextures([172, 118, 66], [116, 73, 36], 1.0);
      map.repeat.set(uvRepeat[0], uvRepeat[1]);
      bumpMap.repeat.set(uvRepeat[0], uvRepeat[1]);
      mat = new THREE.MeshPhysicalMaterial({
        map,
        bumpMap,
        bumpScale: 0.004,
        roughness: 0.4,
        metalness: 0.02,
        clearcoat: 0.14,
        clearcoatRoughness: 0.36,
      });
      break;
    }
    case 'sheesham': {
      const { map, bumpMap } = createWoodTextures([112, 68, 43], [56, 31, 18], 1.25);
      map.repeat.set(uvRepeat[0], uvRepeat[1]);
      bumpMap.repeat.set(uvRepeat[0], uvRepeat[1]);
      mat = new THREE.MeshPhysicalMaterial({
        map,
        bumpMap,
        bumpScale: 0.0045,
        roughness: 0.38,
        metalness: 0.03,
        clearcoat: 0.15,
        clearcoatRoughness: 0.34,
      });
      break;
    }
    case 'malabar-rosewood': {
      const { map, bumpMap } = createWoodTextures([88, 44, 32], [38, 17, 12], 1.15);
      map.repeat.set(uvRepeat[0], uvRepeat[1]);
      bumpMap.repeat.set(uvRepeat[0], uvRepeat[1]);
      mat = new THREE.MeshPhysicalMaterial({
        map,
        bumpMap,
        bumpScale: 0.0038,
        roughness: 0.35,
        metalness: 0.03,
        clearcoat: 0.18,
        clearcoatRoughness: 0.3,
      });
      break;
    }
    case 'gurjan-ply': {
      const map = createGurjanPlyTexture();
      mat = new THREE.MeshStandardMaterial({
        map,
        roughness: 0.52,
        metalness: 0.01,
      });
      break;
    }
    case 'afx-obsidian': {
      mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#19191B'),
        roughness: 0.93,
        metalness: 0.02,
        envMapIntensity: 0.28,
      });
      break;
    }
    case 'afx-chalk': {
      mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#EFECE5'),
        roughness: 0.92,
        metalness: 0.01,
        envMapIntensity: 0.32,
      });
      break;
    }
    case 'kanpur-tan':
    case 'kanpur-espresso':
    case 'kanpur-obsidian': {
      const colorHex =
        key === 'kanpur-tan'
          ? '#A35F33'
          : key === 'kanpur-espresso'
            ? '#3B2419'
            : '#1C1B1A';
      const bumpMap = createPebbleBumpTexture(1.2);
      mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorHex),
        bumpMap,
        bumpScale: 0.0035,
        roughness: 0.56,
        metalness: 0.02,
        sheen: 0.22,
        sheenRoughness: 0.6,
      });
      break;
    }
    case 'malabar-cane': {
      const { map, alphaMap } = createMalabarCaneTextures();
      mat = new THREE.MeshStandardMaterial({
        map,
        alphaMap,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
        roughness: 0.62,
        metalness: 0.02,
      });
      break;
    }
    case 'kutch-wool': {
      const bumpMap = createPebbleBumpTexture(2.6);
      mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#3E3D3B'),
        bumpMap,
        bumpScale: 0.005,
        roughness: 0.88,
        metalness: 0.0,
      });
      break;
    }
    case 'makrana-marble': {
      const map = createMarbleTexture(
        '#F4F1EB',
        'rgba(165, 158, 146, 0.34)',
        'rgba(196, 173, 132, 0.22)'
      );
      mat = new THREE.MeshPhysicalMaterial({
        map,
        roughness: 0.28,
        metalness: 0.02,
        clearcoat: 0.18,
        clearcoatRoughness: 0.26,
      });
      break;
    }
    case 'udaipur-marble': {
      const map = createMarbleTexture(
        '#213C2E',
        'rgba(155, 194, 170, 0.30)',
        'rgba(18, 32, 24, 0.48)'
      );
      mat = new THREE.MeshPhysicalMaterial({
        map,
        roughness: 0.27,
        metalness: 0.03,
        clearcoat: 0.2,
        clearcoatRoughness: 0.25,
      });
      break;
    }
    case 'moradabad-brass': {
      mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#C59B57'),
        metalness: 0.92,
        roughness: 0.26,
        clearcoat: 0.1,
      });
      break;
    }
    case 'deccan-steel': {
      mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#232220'),
        metalness: 0.78,
        roughness: 0.52,
      });
      break;
    }
    case 'brushed-alu': {
      mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#C7C9CC'),
        metalness: 0.88,
        roughness: 0.28,
      });
      break;
    }
    case 'kerala-coir': {
      const bumpMap = createPebbleBumpTexture(3.4);
      mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#1B1917'),
        bumpMap,
        bumpScale: 0.008,
        roughness: 0.96,
        metalness: 0.0,
      });
      break;
    }
    case 'afx-anthracite': {
      mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#252629'),
        roughness: 0.93,
        metalness: 0.03,
        envMapIntensity: 0.3,
      });
      break;
    }
    case 'kala-cotton': {
      mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#302D29'),
        roughness: 0.92,
        metalness: 0.0,
      });
      break;
    }
    case 'nilgiri-cork': {
      const bumpMap = createPebbleBumpTexture(2.9);
      mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#B5895A'),
        bumpMap,
        bumpScale: 0.006,
        roughness: 0.86,
        metalness: 0.0,
      });
      break;
    }
    case 'frosted-quartz': {
      mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#FFF6E5'),
        emissive: new THREE.Color('#FFD9A0'),
        emissiveIntensity: 0.85,
        roughness: 0.32,
        transmission: 0.15,
      });
      break;
    }
    case 'bhadohi-wool': {
      const bumpMap = createPebbleBumpTexture(4.2);
      mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#2B2927'),
        bumpMap,
        bumpScale: 0.007,
        roughness: 0.95,
        metalness: 0.0,
      });
      break;
    }
  }

  materialCache.set(cacheKey, mat!);
  return mat!;
}
