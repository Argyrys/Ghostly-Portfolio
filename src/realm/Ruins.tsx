// Believable ancient architecture for The Realm — merged geometry so a whole
// cathedral costs a couple of draw calls, with procedural stone on every face.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Vec3 } from "./config";
import { stoneMat, pathMat, rockMat, metalMat, mossMat, waterNormalMap } from "./materials";

/* ── geometry helpers ────────────────────────────────────────── */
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

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

function place(g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz);
  _q.setFromEuler(_e);
  _p.set(x, y, z);
  _s.set(sx, sy, sz);
  g.applyMatrix4(_m.compose(_p, _q, _s));
  return g;
}

/** Give each box face a constant texel density (texture tile ≈ `tile` units). */
function scaleBoxUV(g: THREE.BufferGeometry, w: number, h: number, d: number, tile: number) {
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  for (let f = 0; f < 6; f += 1) {
    const su = f < 2 ? d / tile : w / tile;
    const sv = f < 2 ? h / tile : f < 4 ? d / tile : h / tile;
    for (let k = 0; k < 4; k += 1) {
      const i = f * 4 + k;
      uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
    }
  }
  uv.needsUpdate = true;
}

function box(w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, tile = 3) {
  const g = new THREE.BoxGeometry(w, h, d);
  scaleBoxUV(g, w, h, d, tile);
  return place(g, x, y, z, rx, ry, rz);
}

function cyl(rTop: number, rBot: number, h: number, seg: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  const circ = Math.PI * (rTop + rBot);
  const tile = 3;
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, uv.getX(i) * (circ / tile), uv.getY(i) * (h / tile));
  }
  uv.needsUpdate = true;
  return place(g, x, y, z, rx, ry, rz);
}

function torus(R: number, tube: number, arc: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.TorusGeometry(R, tube, 6, Math.max(10, Math.round(arc * 14)), arc);
  return place(g, x, y, z, rx, ry, rz);
}

function blob(r: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.IcosahedronGeometry(r, 0);
  return place(g, x, y, z, rx, ry, rz, sx, sy, sz);
}

function merge(parts: THREE.BufferGeometry[]) {
  if (parts.length === 0) return new THREE.BufferGeometry();
  const merged = mergeGeometries(parts, false) ?? new THREE.BufferGeometry();
  parts.forEach((g) => g.dispose());
  return merged;
}

/* ── shared emissive window glass ────────────────────────────── */
const windowGlow = new THREE.MeshBasicMaterial({
  color: "#6fbf9a",
  transparent: true,
  opacity: 0.42,
  side: THREE.DoubleSide,
  depthWrite: false,
});

/* ── Gothic cathedral ruin ───────────────────────────────────── */
type RuinGeo = { stone: THREE.BufferGeometry; trim: THREE.BufferGeometry; glass: THREE.BufferGeometry; ivy: THREE.BufferGeometry };

function buildCathedral(seed: number): RuinGeo {
  const rand = mulberry(seed);
  const S: THREE.BufferGeometry[] = [];
  const T: THREE.BufferGeometry[] = [];
  const G: THREE.BufferGeometry[] = [];
  const M: THREE.BufferGeometry[] = [];

  const W = 15;
  const L = 40;
  const H = 26;
  const TH = 1.3;
  const baseY = 0;

  // foundations and worn steps
  S.push(box(W + 4, 1.6, L + 4, 0, baseY + 0.8, 0, 0, 0, 0, 4));
  S.push(box(W + 7, 0.6, L + 7, 0, baseY + 0.25, 0, 0, 0, 0, 5));
  S.push(box(W + 1.4, 0.5, L + 1.4, 0, baseY + 1.85, 0, 0, 0, 0, 4));

  const bays = 7;
  const bay = L / bays;

  for (let i = 0; i < bays; i += 1) {
    const z = -L / 2 + bay * (i + 0.5);
    for (const side of [-1, 1]) {
      const x = side * (W / 2 + TH / 2);
      const h = H * (0.62 + rand() * 0.34);
      S.push(box(TH, h, bay * 0.94, x, h / 2 + 2.1, z, 0, 0, 0, 3));
      // broken crown: a few missing blocks read as erosion
      if (rand() > 0.35) S.push(box(TH * 0.9, 1.1, bay * 0.3, x, h + 2.2, z + (rand() - 0.5) * bay * 0.4, 0, 0, 0, 3));

      if (i > 0 && i < bays - 1) {
        const wy = H * 0.42 + 2.1;
        const wh = H * 0.24;
        // recessed, faintly lit lancet window
        G.push(box(0.12, wh, 1.9, x - side * (TH / 2 + 0.06), wy, z, 0, 0, 0, 2));
        T.push(torus(1.02, 0.16, Math.PI, x - side * (TH / 2 + 0.08), wy + wh / 2, z, 0, Math.PI / 2, 0));
        S.push(box(TH + 0.6, 0.28, 2.2, x - side * 0.1, wy - wh / 2 - 0.2, z, 0, 0, 0, 2));
      }
    }

    if (i % 2 === 0) {
      for (const side of [-1, 1]) {
        const x = side * (W / 2 + 2.7);
        S.push(box(2.0, 1.0, 2.4, x, 2.6, z, 0, 0, 0, 3));
        S.push(box(1.5, H * 0.8, 2.0, x, H * 0.4 + 2.1, z, 0, 0, 0, 3));
        S.push(box(1.1, H * 0.28, 1.4, x, H * 0.82 + 2.1, z, 0, 0, 0, 3));
        T.push(torus(3.0, 0.34, Math.PI * 0.72, side * (W / 2 + 1.3), H * 0.64 + 2.1, z, 0, 0, side > 0 ? 0 : Math.PI * 0.28));
      }
    }
  }

  // façade — flanking walls + arch over the doorway
  const front = L / 2;
  const doorW = 7;
  const doorH = 12;
  S.push(box((W - doorW) / 2, H, 1.8, -(doorW / 2 + (W - doorW) / 4), H / 2 + 2.1, front, 0, 0, 0, 3));
  S.push(box((W - doorW) / 2, H, 1.8, doorW / 2 + (W - doorW) / 4, H / 2 + 2.1, front, 0, 0, 0, 3));
  S.push(box(doorW, H - doorH, 1.8, 0, doorH + (H - doorH) / 2 + 2.1, front, 0, 0, 0, 3));
  T.push(torus(doorW / 2, 0.45, Math.PI, 0, doorH + 2.1, front + 0.15, 0, 0, 0));
  S.push(box(doorW + 2.4, 0.5, 2.4, 0, doorH + 2.4, front + 0.2, 0, 0, 0, 3));

  // rose window
  const roseY = H * 0.72 + 2.1;
  T.push(torus(3.4, 0.3, Math.PI * 2, 0, roseY, front + 0.9, 0, 0, 0));
  T.push(torus(0.7, 0.22, Math.PI * 2, 0, roseY, front + 0.95, 0, 0, 0));
  for (let k = 0; k < 8; k += 1) {
    T.push(box(0.18, 6.6, 0.22, 0, roseY, front + 0.9, 0, 0, (k * Math.PI) / 8, 2));
  }
  const disc = new THREE.CircleGeometry(3.18, 32);
  G.push(place(disc, 0, roseY, front + 0.78));

  // twin towers, one clearly broken
  for (const side of [-1, 1]) {
    const x = side * (W / 2 + 4.4);
    const bz = front - 3.2;
    S.push(box(6.4, H + 9, 6.4, x, (H + 9) / 2 + 2.1, bz, 0, 0, 0, 4));
    S.push(box(5.4, 10, 5.4, x, H + 14 + 2.1, bz, 0, 0, 0, 4));
    // crenellations, one leaning
    for (let k = 0; k < 4; k += 1) {
      S.push(
        box(
          1.5,
          2.3,
          1.5,
          x + (k < 2 ? -2 : 2),
          H + 19 + 1.15 + 2.1,
          bz + (k % 2 ? 2 : -2),
          k === 3 ? 0.16 : 0,
          0,
          k === 1 ? -0.12 : 0,
          3,
        ),
      );
    }
    if (side > 0) {
      S.push(cyl(0.2, 1.7, 9, 6, x, H + 19 + 4.5 + 2.1, bz, 0.08, 0, 0.06));
    }
    G.push(box(0.14, 3.2, 0.9, x - side * 3.25, H * 0.55 + 2.1, bz, 0, 0, 0, 2));
    G.push(box(0.14, 2.4, 0.8, x - side * 3.25, H * 0.85 + 2.1, bz, 0, 0, 0, 2));
  }

  // collapsed roof ribs
  for (let k = 0; k < 4; k += 1) {
    S.push(box(0.7, 0.7, L * 0.52, (k - 1.5) * 3.4, H * 0.9 + 2.1, -L * 0.06, (k % 2 ? 1 : -1) * 0.15, k * 0.03, 0, 3));
  }

  // fallen masonry
  for (let k = 0; k < 12; k += 1) {
    S.push(
      box(
        1 + rand() * 2.4,
        0.6 + rand() * 1.6,
        1 + rand() * 2.4,
        (rand() - 0.5) * (W + 12),
        0.9 + rand() * 0.4,
        (rand() - 0.5) * (L + 12),
        rand() * 0.6,
        rand() * 3.1,
        rand() * 0.4,
        3,
      ),
    );
  }

  // ivy and moss clinging to the walls
  for (let k = 0; k < 30; k += 1) {
    const side = k % 2 === 0 ? -1 : 1;
    const x = side * (W / 2 + TH * 0.7);
    const z = -L / 2 + rand() * L;
    const y = 2.6 + rand() * H * 0.55;
    M.push(blob(0.9 + rand() * 1.5, x, y, z, 1.4, 0.5, 1.5, rand() * 3, rand() * 3, rand() * 3));
  }

  return { stone: merge(S), trim: merge(T), glass: merge(G), ivy: merge(M) };
}

export function CathedralRuin({
  position,
  rotation = 0,
  scale = 1,
  seed = 1,
  shadows = true,
}: {
  position: Vec3;
  rotation?: number;
  scale?: number;
  seed?: number;
  shadows?: boolean;
}) {
  const geo = useMemo(() => buildCathedral(seed), [seed]);
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      <mesh geometry={geo.stone} material={stoneMat} castShadow={shadows} receiveShadow={shadows} />
      <mesh geometry={geo.trim} material={metalMat} castShadow={shadows} receiveShadow={shadows} />
      <mesh geometry={geo.glass} material={windowGlow} />
      <mesh geometry={geo.ivy} material={mossMat} castShadow={false} />
    </group>
  );
}

/* ── Ruined arcade / cloister ────────────────────────────────── */
function buildArcade(seed: number) {
  const rand = mulberry(seed);
  const S: THREE.BufferGeometry[] = [];
  const T: THREE.BufferGeometry[] = [];
  const columns = 7;
  const spacing = 5.2;
  for (let i = 0; i < columns; i += 1) {
    const x = -spacing * (columns - 1) / 2 + i * spacing;
    const broken = rand() > 0.72;
    const h = broken ? 4.5 + rand() * 2.5 : 8 + rand() * 2;
    S.push(box(1.9, 0.7, 1.9, x, 0.35, 0, 0, 0, 0, 2));
    S.push(cyl(0.55, 0.78, h, 10, x, h / 2 + 0.7, 0, 0, 0, 0));
    S.push(box(1.6, 0.55, 1.6, x, h + 0.95, 0, 0, 0, 0, 2));
    if (broken) {
      S.push(box(1.1, 0.8, 1.1, x + 0.3, h + 1.4, 0.2, 0.3, 0.4, 0.2, 2));
    } else if (i < columns - 1) {
      T.push(torus(spacing / 2, 0.26, Math.PI, x + spacing / 2, h + 1.0, 0, 0, 0, 0));
    }
  }
  return { stone: merge(S), trim: merge(T) };
}

export function Arcade({ position, rotation = 0, scale = 1, seed = 7, shadows = true }: { position: Vec3; rotation?: number; scale?: number; seed?: number; shadows?: boolean }) {
  const geo = useMemo(() => buildArcade(seed), [seed]);
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      <mesh geometry={geo.stone} material={stoneMat} castShadow={shadows} receiveShadow={shadows} />
      <mesh geometry={geo.trim} material={metalMat} castShadow={shadows} receiveShadow={shadows} />
    </group>
  );
}

/* ── Worn stone pathway (instanced slabs) ────────────────────── */
export function StonePath({
  from,
  to,
  width = 5,
  bend = 0,
  seed = 1,
}: {
  from: Vec3;
  to: Vec3;
  width?: number;
  bend?: number;
  seed?: number;
}) {
  const matrices = useMemo(() => {
    const mid = new THREE.Vector3(
      (from[0] + to[0]) / 2 + (to[2] - from[2]) * bend * 0.14,
      from[1],
      (from[2] + to[2]) / 2 - (to[0] - from[0]) * bend * 0.14,
    );
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(...from),
      mid,
      new THREE.Vector3(...to),
    ]);
    const length = curve.getLength();
    const count = Math.max(3, Math.round(length / 1.4));
    const rand = mulberry(seed);
    const out: THREE.Matrix4[] = [];
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const tan = new THREE.Vector3();
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      const p = curve.getPointAt(t);
      tan.copy(curve.getTangentAt(t));
      const rotY = Math.atan2(tan.x, tan.z);
      const px = -tan.z;
      const pz = tan.x;
      for (const side of [-1, 1]) {
        e.set((rand() - 0.5) * 0.04, rotY + (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.04);
        q.setFromEuler(e);
        out.push(
          new THREE.Matrix4().compose(
            new THREE.Vector3(p.x + px * side * width * 0.24, from[1] + 0.12 + (rand() - 0.5) * 0.04, p.z + pz * side * width * 0.24),
            q,
            new THREE.Vector3(width * 0.74, 1, 1.15 + rand() * 0.25),
          ),
        );
      }
    }
    return out;
  }, [from, to, width, bend, seed]);

  return (
    <instancedMesh
      args={[undefined, undefined, matrices.length]}
      material={pathMat}
      castShadow
      receiveShadow
      onUpdate={(self) => {
        matrices.forEach((m, i) => self.setMatrixAt(i, m));
        self.instanceMatrix.needsUpdate = true;
      }}
    >
      <boxGeometry args={[0.68, 0.16, 1]} />
    </instancedMesh>
  );
}

/* ── Distant mountain silhouettes ────────────────────────────── */
const mountainMat = new THREE.MeshBasicMaterial({ color: "#0c2a1f", fog: false });
const mountainFarMat = new THREE.MeshBasicMaterial({ color: "#12362a", fog: false });

function buildRange(seed: number, ring: { radius: number; count: number; hMin: number; hMax: number }) {
  const rand = mulberry(seed);
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < ring.count; i += 1) {
    const a = (i / ring.count) * Math.PI * 2 + rand() * 0.22;
    const dist = ring.radius * (0.86 + rand() * 0.3);
    const h = ring.hMin + rand() * (ring.hMax - ring.hMin);
    const r = h * (0.42 + rand() * 0.5);
    const apex = 60 + rand() * 130;
    const g = new THREE.ConeGeometry(r, h, 5 + Math.floor(rand() * 3), 1);
    place(g, Math.cos(a) * dist, apex - h / 2, Math.sin(a) * dist, 0, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
    parts.push(g);
  }
  return merge(parts);
}

export function MountainRange({ seed = 3 }: { seed?: number }) {
  const near = useMemo(() => buildRange(seed, { radius: 250, count: 16, hMin: 120, hMax: 300 }), [seed]);
  const far = useMemo(() => buildRange(seed + 9, { radius: 360, count: 14, hMin: 160, hMax: 360 }), [seed]);
  return (
    <group>
      <mesh geometry={far} material={mountainFarMat} frustumCulled={false} />
      <mesh geometry={near} material={mountainMat} frustumCulled={false} />
    </group>
  );
}

/* ── Dark reflective pool ────────────────────────────────────── */
function buildRim(radius: number, seed: number) {
  const rand = mulberry(seed);
  const parts: THREE.BufferGeometry[] = [];
  const count = 26;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const r = radius + (rand() - 0.5) * 0.7;
    const w = 1.4 + rand() * 1.6;
    parts.push(
      box(
        w,
        0.6 + rand() * 0.5,
        1.6 + rand() * 1.2,
        Math.cos(a) * r,
        0.28 + rand() * 0.12,
        Math.sin(a) * r,
        (rand() - 0.5) * 0.12,
        -a,
        (rand() - 0.5) * 0.12,
        2,
      ),
    );
  }
  return merge(parts);
}

export function ReflectivePool({ center, radius = 15, seed = 4 }: { center: Vec3; radius?: number; seed?: number }) {
  const rim = useMemo(() => buildRim(radius, seed), [radius, seed]);
  const normal = useMemo(() => {
    const t = waterNormalMap().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(7, 7);
    t.needsUpdate = true;
    return t;
  }, []);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const normalScale = useMemo(() => new THREE.Vector2(0.42, 0.42), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    normal.offset.x = Math.sin(t * 0.03) * 0.12 + t * 0.004;
    normal.offset.y = Math.cos(t * 0.024) * 0.1 + t * 0.003;
    if (mat.current) mat.current.envMapIntensity = 1.15 + Math.sin(t * 0.35) * 0.15;
  });

  return (
    <group position={center}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[radius, 64]} />
        <meshStandardMaterial
          ref={mat}
          color="#031510"
          roughness={0.07}
          metalness={0.85}
          normalMap={normal}
          normalScale={normalScale}
          envMapIntensity={1.2}
        />
      </mesh>
      <mesh geometry={rim} material={stoneMat} castShadow receiveShadow />
      {/* faint bioluminescent rim under the water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[radius * 0.82, radius * 0.97, 64]} />
        <meshBasicMaterial color="#2fe58f" transparent opacity={0.06} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

/* ── Rubble field — scattered broken stone ───────────────────── */
export function RubbleField({ center, radius = 50, count = 70, seed = 5 }: { center: Vec3; radius?: number; count?: number; seed?: number }) {
  const matrices = useMemo(() => {
    const rand = mulberry(seed);
    return Array.from({ length: count }, () => {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * radius;
      const sc = 0.25 + rand() * 1.5;
      const e = new THREE.Euler(rand() * 3.1, rand() * 3.1, rand() * 3.1);
      const q = new THREE.Quaternion().setFromEuler(e);
      return new THREE.Matrix4().compose(
        new THREE.Vector3(center[0] + Math.cos(a) * r, center[1] + sc * 0.18, center[2] + Math.sin(a) * r),
        q,
        new THREE.Vector3(sc, sc * (0.5 + rand() * 0.6), sc),
      );
    });
  }, [center, radius, count, seed]);

  return (
    <instancedMesh
      args={[undefined, undefined, matrices.length]}
      material={rockMat}
      castShadow
      receiveShadow
      onUpdate={(self) => {
        matrices.forEach((m, i) => self.setMatrixAt(i, m));
        self.instanceMatrix.needsUpdate = true;
      }}
    >
      <dodecahedronGeometry args={[0.7, 0]} />
    </instancedMesh>
  );
}
