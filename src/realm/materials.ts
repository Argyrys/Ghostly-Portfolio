// Procedural PBR material library for The Realm.
// Everything is generated on load from deterministic noise — no external
// texture downloads — and cached so the world keeps a single shared set of
// albedo / normal / roughness maps.

import * as THREE from "three";

/* ── deterministic helpers ───────────────────────────────────── */
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function smoothstep(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

type Noise = (x: number, y: number) => number;

/** Value noise that wraps exactly on the unit square (tileable). */
function tileNoise(period: number, seed: number): Noise {
  const rand = mulberry(seed);
  const grid = new Float32Array(period * period);
  for (let i = 0; i < grid.length; i += 1) grid[i] = rand();
  const at = (x: number, y: number) => {
    const xx = ((x % period) + period) % period;
    const yy = ((y % period) + period) % period;
    return grid[yy * period + xx];
  };
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const sx = xf * xf * (3 - 2 * xf);
    const sy = yf * yf * (3 - 2 * yf);
    const v00 = at(xi, yi);
    const v10 = at(xi + 1, yi);
    const v01 = at(xi, yi + 1);
    const v11 = at(xi + 1, yi + 1);
    return mix(mix(v00, v10, sx), mix(v01, v11, sx), sy);
  };
}

type Fbm = (u: number, v: number) => number;

/** Fractal value noise — u,v are 0..1 and the field tiles seamlessly. */
function fbm(seed: number, basePeriod = 4, octaves = 4, gain = 0.5): Fbm {
  const layers: { n: Noise; p: number; a: number }[] = [];
  let amp = 1;
  let total = 0;
  for (let i = 0; i < octaves; i += 1) {
    const p = basePeriod * 2 ** i;
    layers.push({ n: tileNoise(p, seed + i * 1619), p, a: amp });
    total += amp;
    amp *= gain;
  }
  return (u, v) => {
    let sum = 0;
    for (let i = 0; i < layers.length; i += 1) {
      const l = layers[i];
      sum += l.n(u * l.p, v * l.p) * l.a;
    }
    return sum / total;
  };
}

/* ── PBR map generation ──────────────────────────────────────── */
export type PbrMaps = {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
};

type Sample = {
  h: number; // height 0..1 (cavity detail)
  r: number;
  g: number;
  b: number;
  rough: number;
};

function canvasTexture(canvas: HTMLCanvasElement, srgb: boolean) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildMaps(
  size: number,
  normalStrength: number,
  sample: (u: number, v: number) => Sample,
): PbrMaps {
  const heights = new Float32Array(size * size);
  const albedo = new Uint8ClampedArray(size * size * 4);
  const rough = new Uint8ClampedArray(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const s = sample(u, v);
      const i = y * size + x;
      heights[i] = s.h;
      const j = i * 4;
      albedo[j] = s.r;
      albedo[j + 1] = s.g;
      albedo[j + 2] = s.b;
      albedo[j + 3] = 255;
      const rr = clamp01(s.rough) * 255;
      rough[j] = rr;
      rough[j + 1] = rr;
      rough[j + 2] = rr;
      rough[j + 3] = 255;
    }
  }

  const normal = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    const yUp = ((y - 1 + size) % size) * size;
    const yDn = ((y + 1) % size) * size;
    const yC = y * size;
    for (let x = 0; x < size; x += 1) {
      const xL = (x - 1 + size) % size;
      const xR = (x + 1) % size;
      const nx = (heights[yC + xL] - heights[yC + xR]) * normalStrength;
      const ny = (heights[yUp + x] - heights[yDn + x]) * normalStrength;
      const len = Math.hypot(nx, ny, 1);
      const j = (yC + x) * 4;
      normal[j] = ((nx / len) * 0.5 + 0.5) * 255;
      normal[j + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      normal[j + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      normal[j + 3] = 255;
    }
  }

  const mk = (data: Uint8ClampedArray, srgb: boolean) => {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(size, size);
    img.data.set(data);
    ctx.putImageData(img, 0, 0);
    return canvasTexture(c, srgb);
  };

  return { map: mk(albedo, true), normalMap: mk(normal, false), roughnessMap: mk(rough, false) };
}

/* ── Stone / masonry ─────────────────────────────────────────── */
let _stone: PbrMaps | null = null;
function stoneMaps() {
  if (_stone) return _stone;
  const n1 = fbm(1111, 3, 5, 0.55);
  const n2 = fbm(2222, 9, 4, 0.5);
  const n3 = fbm(3333, 18, 3, 0.5);
  const moss = fbm(4444, 3, 4, 0.55);

  _stone = buildMaps(512, 9, (u, v) => {
    // coursed masonry blocks, offset every row
    const rows = 5;
    const cols = 3;
    const row = Math.floor(v * rows);
    const fy = v * rows - row;
    const fx = (u * cols + (row % 2) * 0.5) % 1;
    const edgeX = Math.min(fx, 1 - fx);
    const edgeY = Math.min(fy, 1 - fy);
    const seam = 1 - smoothstep(0.006, 0.045, Math.min(edgeX, edgeY));

    const grain = n1(u, v);
    const pitting = n2(u, v);
    const fine = n3(u, v);
    // erosion cracks: ridged high-frequency noise
    const ridge = 1 - Math.abs(n2(u * 1.7 + 0.3, v * 1.7) * 2 - 1);
    const crack = Math.pow(clamp01(ridge), 14) * 0.9;
    const mossMask = smoothstep(0.52, 0.78, moss(u, v)) * (0.35 + 0.65 * smoothstep(0.4, 1, v));
    const wet = smoothstep(0.66, 0.9, n1(u * 2.3, v * 2.3)) * 0.5;

    const baseVal = 0.36 + grain * 0.32 + (pitting - 0.5) * 0.12;
    let r = baseVal * 168;
    let g = baseVal * 174;
    let b = baseVal * 166;
    // cool damp stone tint
    b += 6;
    // moss
    r = mix(r, 44, mossMask * 0.8);
    g = mix(g, 96, mossMask * 0.8);
    b = mix(b, 62, mossMask * 0.8);
    // recesses
    const dark = clamp01(seam * 0.75 + crack * 0.65 + wet * 0.12);
    r *= 1 - dark * 0.72;
    g *= 1 - dark * 0.68;
    b *= 1 - dark * 0.7;
    // fine damp speckle
    const speck = fine > 0.78 ? 1.12 : fine < 0.16 ? 0.86 : 1;
    r *= speck;
    g *= speck;
    b *= speck;

    const h = clamp01(grain * 0.5 + fine * 0.16 - seam * 0.34 - crack * 0.55 + pitting * 0.12);
    const rough = clamp01(0.8 + fine * 0.16 - wet * 0.22 + mossMask * 0.06 - seam * 0.04);
    return { h, r, g, b, rough };
  });
  return _stone;
}

/* ── Forest ground (moss, soil, leaf litter) ─────────────────── */
let _ground: PbrMaps | null = null;
function groundMaps() {
  if (_ground) return _ground;
  const n1 = fbm(8081, 4, 5, 0.55);
  const n2 = fbm(9091, 11, 4, 0.5);
  const n3 = fbm(7171, 22, 3, 0.5);
  const patch = fbm(6161, 2, 3, 0.5);

  _ground = buildMaps(512, 7, (u, v) => {
    const moss = smoothstep(0.36, 0.66, patch(u, v));
    const clump = n1(u, v);
    const leaf = n2(u, v);
    const grit = n3(u, v);

    let r = mix(24, 44, moss) + clump * 18;
    let g = mix(34, 74, moss) + clump * 26;
    let b = mix(24, 48, moss) + clump * 16;
    // pale mist-moss patches
    const pale = smoothstep(0.7, 0.9, patch(u * 3.1 + 0.3, v * 3.1));
    r = mix(r, 82, pale * 0.5);
    g = mix(g, 112, pale * 0.5);
    b = mix(b, 84, pale * 0.5);
    // scattered stones / leaf litter
    if (leaf > 0.82) {
      r = mix(r, 70, 0.4);
      g = mix(g, 66, 0.35);
      b = mix(b, 54, 0.3);
    } else if (leaf < 0.12) {
      r *= 0.62;
      g *= 0.62;
      b *= 0.62;
    }
    r *= 0.86 + grit * 0.28;
    g *= 0.86 + grit * 0.28;
    b *= 0.86 + grit * 0.28;

    const h = clamp01(clump * 0.6 + grit * 0.2 + (leaf > 0.82 ? 0.16 : 0));
    const rough = clamp01(0.94 - moss * 0.06 + grit * 0.04);
    return { h, r, g, b, rough };
  });
  return _ground;
}

/* ── Bark ────────────────────────────────────────────────────── */
let _bark: PbrMaps | null = null;
function barkMaps() {
  if (_bark) return _bark;
  const vertical = fbm(3131, 5, 4, 0.55);
  const fine = fbm(4242, 17, 3, 0.5);
  const moss = fbm(5151, 3, 3, 0.5);

  _bark = buildMaps(256, 8, (u, v) => {
    // stretched horizontally → vertical grain
    const groove = vertical(u * 2.6, v * 0.55);
    const ridge = Math.pow(clamp01(1 - Math.abs(groove * 2 - 1)), 2.4);
    const pores = fine(u * 3, v * 1.4);
    const mossMask = smoothstep(0.6, 0.82, moss(u, v)) * 0.7;

    let r = 34 + ridge * 30 + pores * 12;
    let g = 32 + ridge * 26 + pores * 10;
    let b = 27 + ridge * 20 + pores * 8;
    r = mix(r, 42, mossMask);
    g = mix(g, 76, mossMask);
    b = mix(b, 50, mossMask);
    const dark = 1 - ridge * 0.35 - pores * 0.12;
    r *= dark;
    g *= dark;
    b *= dark;

    const h = clamp01(ridge * 0.7 + pores * 0.2);
    const rough = clamp01(0.92 + pores * 0.06);
    return { h, r, g, b, rough };
  });
  return _bark;
}

/* ── Dark corroded iron ──────────────────────────────────────── */
let _metal: PbrMaps | null = null;
function metalMaps() {
  if (_metal) return _metal;
  const n1 = fbm(1234, 6, 4, 0.55);
  const n2 = fbm(5678, 13, 3, 0.5);
  const n3 = fbm(9012, 2, 3, 0.5);

  _metal = buildMaps(256, 5, (u, v) => {
    const patina = smoothstep(0.5, 0.8, n3(u, v));
    const pitting = n2(u, v);
    const grain = n1(u, v);
    const scratch = Math.pow(clamp01(1 - Math.abs(n2(u * 4.2, v * 0.7) * 2 - 1)), 18);

    let r = 40 + grain * 24;
    let g = 44 + grain * 24;
    let b = 43 + grain * 22;
    // green corrosion bloom
    r = mix(r, 34, patina * 0.55);
    g = mix(g, 86, patina * 0.55);
    b = mix(b, 62, patina * 0.55);
    // dark pitting / rust
    const dark = clamp01(pitting * 0.5 + scratch * 0.4);
    r *= 1 - dark * 0.6;
    g *= 1 - dark * 0.55;
    b *= 1 - dark * 0.55;

    const h = clamp01(0.5 + grain * 0.24 - pitting * 0.28 - scratch * 0.2);
    const rough = clamp01(0.38 + patina * 0.34 + pitting * 0.16);
    return { h, r, g, b, rough };
  });
  return _metal;
}

/* ── water ripple normal map ─────────────────────────────────── */
let _waterNormal: THREE.Texture | null = null;
export function waterNormalMap(): THREE.Texture {
  if (_waterNormal) return _waterNormal;
  const size = 256;
  const a = fbm(2468, 4, 3, 0.55);
  const b = fbm(1357, 7, 3, 0.5);
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      heights[y * size + x] =
        Math.sin((u * 6.0 + a(u, v) * 2.4) * Math.PI) * 0.5 +
        Math.sin((v * 5.0 - b(u, v) * 1.8) * Math.PI) * 0.5 +
        a(u * 2, v * 2) * 0.6;
    }
  }
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const xL = (x - 1 + size) % size;
      const xR = (x + 1) % size;
      const yU = ((y - 1 + size) % size) * size;
      const yD = ((y + 1) % size) * size;
      const yC = y * size;
      const nx = (heights[yC + xL] - heights[yC + xR]) * 2.2;
      const ny = (heights[yU + x] - heights[yD + x]) * 2.2;
      const len = Math.hypot(nx, ny, 1);
      const j = (yC + x) * 4;
      data[j] = ((nx / len) * 0.5 + 0.5) * 255;
      data[j + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      data[j + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      data[j + 3] = 255;
    }
  }
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  img.data.set(data);
  ctx.putImageData(img, 0, 0);
  _waterNormal = canvasTexture(c, false);
  return _waterNormal;
}

/* ── material factory ────────────────────────────────────────── */
type Kind = "stone" | "ground" | "bark" | "metal";

const mapCache = new Map<string, PbrMaps>();
function mapsFor(kind: Kind, repeatX: number, repeatY: number): PbrMaps {
  const key = `${kind}:${repeatX}:${repeatY}`;
  const hit = mapCache.get(key);
  if (hit) return hit;
  const base = kind === "stone" ? stoneMaps() : kind === "ground" ? groundMaps() : kind === "bark" ? barkMaps() : metalMaps();
  const clone = (t: THREE.Texture) => {
    const c = t.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(repeatX, repeatY);
    c.needsUpdate = true;
    return c;
  };
  const out = { map: clone(base.map), normalMap: clone(base.normalMap), roughnessMap: clone(base.roughnessMap) };
  mapCache.set(key, out);
  return out;
}

type MatOpts = {
  color?: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  repeat?: [number, number];
  envMapIntensity?: number;
  flatShading?: boolean;
  side?: THREE.Side;
  transparent?: boolean;
  opacity?: number;
};

function pbrMaterial(kind: Kind, opts: MatOpts = {}) {
  const [rx, ry] = opts.repeat ?? [1, 1];
  const maps = mapsFor(kind, rx, ry);
  return new THREE.MeshStandardMaterial({
    color: opts.color ?? "#ffffff",
    map: maps.map,
    normalMap: maps.normalMap,
    roughnessMap: maps.roughnessMap,
    roughness: opts.roughness ?? 0.92,
    metalness: opts.metalness ?? 0.04,
    emissive: opts.emissive ?? "#000000",
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    envMapIntensity: opts.envMapIntensity ?? 0.65,
    flatShading: opts.flatShading ?? false,
    side: opts.side ?? THREE.FrontSide,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
}

/* ── shared materials ────────────────────────────────────────── */
export const stoneMat = pbrMaterial("stone", { repeat: [2, 2], roughness: 0.9, metalness: 0.03 });
export const stoneDarkMat = pbrMaterial("stone", { repeat: [2, 2], color: "#9aa69f", roughness: 0.94 });
export const pathMat = pbrMaterial("stone", { repeat: [1.4, 1.4], color: "#b9c4bc", roughness: 0.86 });
export const rockMat = pbrMaterial("stone", { repeat: [1.6, 1.6], color: "#8e9a92", roughness: 0.95, metalness: 0.01 });
export const rockDarkMat = pbrMaterial("stone", { repeat: [1.6, 1.6], color: "#5d6a62", roughness: 0.97, metalness: 0.01 });
export const mossMat = pbrMaterial("ground", { repeat: [2, 2], color: "#a9bda9", roughness: 0.96 });
export const barkMat = pbrMaterial("bark", { repeat: [1.5, 2.5], color: "#c4ccc2", roughness: 0.98, metalness: 0 });
export const foliageMat = pbrMaterial("ground", {
  repeat: [2, 2],
  color: "#7b9b83",
  roughness: 0.94,
  emissive: "#0b3a28",
  emissiveIntensity: 0.16,
});
export const metalMat = pbrMaterial("metal", { repeat: [2, 2], color: "#b8c2bd", roughness: 0.5, metalness: 0.82, envMapIntensity: 1 });

/* ── soft radial falloff used for soul-light pools / halos ───── */
let _glow: THREE.Texture | null = null;
export function radialGlowTexture(): THREE.Texture {
  if (_glow) return _glow;
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.28, "rgba(255,255,255,0.55)");
  g.addColorStop(0.58, "rgba(255,255,255,0.16)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _glow = t;
  return t;
}

/* ── environment reflections (equirectangular night sky) ─────── */
let _env: THREE.Texture | null = null;
export function environmentTexture(): THREE.Texture {
  if (_env) return _env;
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#010403");
  sky.addColorStop(0.34, "#03100b");
  sky.addColorStop(0.52, "#0a2a1e");
  sky.addColorStop(0.58, "#174f38");
  sky.addColorStop(0.64, "#071b14");
  sky.addColorStop(1, "#010604");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry(777);
  // soft aurora / cloud glows around the horizon
  for (let i = 0; i < 16; i += 1) {
    const x = rand() * w;
    const y = h * (0.4 + rand() * 0.22);
    const r = 50 + rand() * 150;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const strength = 0.06 + rand() * 0.12;
    g.addColorStop(0, `rgba(110,255,196,${strength})`);
    g.addColorStop(1, "rgba(30,120,86,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // pale moon glow, high and soft
  const moon = ctx.createRadialGradient(w * 0.72, h * 0.2, 0, w * 0.72, h * 0.2, 130);
  moon.addColorStop(0, "rgba(214,255,238,0.5)");
  moon.addColorStop(0.25, "rgba(150,235,200,0.16)");
  moon.addColorStop(1, "rgba(60,150,110,0)");
  ctx.fillStyle = moon;
  ctx.fillRect(0, 0, w, h);

  _env = new THREE.CanvasTexture(c);
  _env.mapping = THREE.EquirectangularReflectionMapping;
  _env.colorSpace = THREE.SRGBColorSpace;
  _env.needsUpdate = true;
  return _env;
}
