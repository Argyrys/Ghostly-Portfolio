// Cinematic portals — rectangles of pure particle light with glowing frames,
// floating runes, lightning arcs, light shafts and a reflection on the floor.

import { useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { REGIONS, floorYFor, type RegionId, type Vec3 } from "./config";
import { stoneMat, metalMat, waterNormalMap } from "./materials";

/* ── Doorway dimensions (portal plane local space) ───────────── */
const PW = 6.8;
const PH = 9.8;
const ASPECT = PW / PH;
const DOOR_HW = 0.28 * PH; // rectangle half-width (local) → 5.5 wide
const CORNER_R = 0.42; // rounded corner radius
// Rect extents in shader uv space — MUST match doorDist() below:
//   c = (0, 0.415), b = (0.28, 0.385)  →  0.03 … 0.80 vertically
const DOOR_BOTTOM = 0.03;
const DOOR_TOP = 0.8;
const FLOOR_Y = (DOOR_BOTTOM - 0.5) * PH; // threshold line
const TOP_Y = (DOOR_TOP - 0.5) * PH; // rectangle top → 7.55 tall (0.73 ratio)

/* ── Shared shaders ──────────────────────────────────────────── */
const portalSurfaceVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const portalSurfaceFragment = /* glsl */ `
  uniform float uTime;
  uniform float uActive;
  uniform vec3 uHue;
  uniform float uSeed;
  uniform float uAspect;
  uniform float uMirror;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  // signed distance to the rounded-rectangle doorway outline
  float doorDist(vec2 p) {
    vec2 c = vec2(0.0, 0.415);          // rect center (uv space)
    vec2 b = vec2(0.28, 0.385);         // half extents — tall rectangle
    float r = 0.05;                     // corner radius
    vec2 q = abs(p - c) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y);
    float d = doorDist(p);
    float inside = smoothstep(0.012, -0.03, d);

    // particle vortex — rising streaks, curls, sparks
    float streak = noise(vec2(p.x * 7.0 + uSeed, p.y * 3.4 - uTime * 1.3));
    float curl = noise(vec2(p.x * 5.0 + sin(p.y * 5.0 + uTime * 0.8) * 0.8 + uSeed, p.y * 4.2 - uTime));
    float fil = pow(abs(sin(p.y * 15.0 - uTime * (2.2 + uActive * 4.0) + p.x * 9.0 + uSeed)), 12.0);
    float spark = pow(noise(vec2(p.x * 34.0 + uSeed, p.y * 30.0 - uTime * 2.6)), 8.0);
    float spark2 = pow(noise(vec2(p.x * 60.0 + uSeed * 2.0, p.y * 54.0 - uTime * 3.4)), 10.0);

    // blinding misty core — brightest at the base where light spills out (image 2)
    float baseGlow = smoothstep(0.40, 0.03, p.y);
    float hotBase = smoothstep(0.16, 0.03, p.y); // white-hot pool at the very bottom
    float haze = 0.5 + 0.5 * noise(vec2(p.x * 3.0 + uSeed, p.y * 2.2 - uTime * 0.5));

    // dense sparkle band hugging the frame — particles crowd the border
    float edgeBand = smoothstep(0.13, 0.0, abs(d + 0.02));
    float edgeSpark = pow(noise(vec2(p.x * 70.0 + uSeed * 3.0, p.y * 64.0 - uTime * 3.0)), 5.0);

    vec3 col = vec3(0.004, 0.018, 0.012);
    col += uHue * haze * 1.05 * inside;
    col += uHue * streak * 0.7 * inside;
    col += uHue * pow(curl, 2.4) * inside;
    col += uHue * fil * inside * (0.5 + uActive * 1.2);
    col += uHue * spark * inside * 2.4;
    col += vec3(0.85, 1.0, 0.93) * spark2 * inside * 2.8;
    col += uHue * baseGlow * inside * 2.4;
    col += vec3(0.92, 1.0, 0.96) * hotBase * inside * 3.2;
    col += vec3(0.9, 1.0, 0.95) * edgeSpark * edgeBand * inside * 3.0;

    // glow hugging the frame from the inside
    float rimIn = smoothstep(-0.11, -0.005, d) * inside;
    col += uHue * rimIn * (1.6 + uActive * 1.8);

    // bright hairline along the frame
    float rim = smoothstep(0.016, 0.0, abs(d + 0.014));
    col += uHue * rim * (2.2 + uActive * 2.0);

    float alpha = (inside * 0.96 + rim) * (0.8 + uActive * 0.2);
    // reflection lying on the floor fades away from the doorway
    alpha *= mix(1.0, pow(max(vUv.y, 0.0), 1.4), uMirror);
    col *= mix(1.0, 0.8, uMirror);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

const ringFragment = /* glsl */ `
  uniform float uTime;
  uniform float uActive;
  uniform vec3 uHue;
  varying vec2 vUv;
  void main() {
    float pulse = 0.6 + 0.4 * sin(uTime * 2.0 + vUv.x * 40.0);
    float dash = smoothstep(0.35, 0.5, abs(fract(vUv.x * 26.0 - uTime * (0.6 + uActive)) - 0.5));
    vec3 col = uHue * (0.7 + dash * 1.6 + uActive * 1.4) * pulse;
    gl_FragColor = vec4(col, 0.85 + uActive * 0.15);
  }
`;

/* ── Door path (rounded rectangle) — frame, particles, runes ─── */
function doorCurve(): THREE.CatmullRomCurve3 {
  const hw = DOOR_HW;
  const r = CORNER_R;
  const yb = FLOOR_Y;
  const yt = TOP_Y;
  const pts: THREE.Vector3[] = [];
  // bottom edge (left → right)
  pts.push(new THREE.Vector3(-hw + r, yb, 0));
  pts.push(new THREE.Vector3(hw - r, yb, 0));
  // bottom-right corner
  for (let i = 1; i <= 3; i += 1) {
    const a = -Math.PI / 2 + (i / 4) * (Math.PI / 2);
    pts.push(new THREE.Vector3(hw - r + Math.cos(a) * r, yb + r + Math.sin(a) * r, 0));
  }
  // right edge
  pts.push(new THREE.Vector3(hw, yt - r, 0));
  // top-right corner
  for (let i = 1; i <= 3; i += 1) {
    const a = 0 + (i / 4) * (Math.PI / 2);
    pts.push(new THREE.Vector3(hw - r + Math.cos(a) * r, yt - r + Math.sin(a) * r, 0));
  }
  // top edge (right → left)
  pts.push(new THREE.Vector3(-hw + r, yt, 0));
  // top-left corner
  for (let i = 1; i <= 3; i += 1) {
    const a = Math.PI / 2 + (i / 4) * (Math.PI / 2);
    pts.push(new THREE.Vector3(-hw + r + Math.cos(a) * r, yt - r + Math.sin(a) * r, 0));
  }
  // left edge
  pts.push(new THREE.Vector3(-hw, yb + r, 0));
  // bottom-left corner
  for (let i = 1; i <= 3; i += 1) {
    const a = Math.PI + (i / 4) * (Math.PI / 2);
    pts.push(new THREE.Vector3(-hw + r + Math.cos(a) * r, yb + r + Math.sin(a) * r, 0));
  }
  return new THREE.CatmullRomCurve3(pts, true, "centripetal");
}

/* ── Twinkling particles tracing the frame ───────────────────── */
function FrameParticles({ curve, hue }: { curve: THREE.CatmullRomCurve3; hue: string }) {
  const ref = useRef<THREE.Points>(null);
  const COUNT = 150;

  const { base, seeds } = useMemo(() => {
    const pts = curve.getSpacedPoints(COUNT);
    const base = new Float32Array(COUNT * 3);
    const seeds = new Float32Array(COUNT * 3); // phase, amplitude, speed
    pts.forEach((p, i) => {
      base[i * 3] = p.x;
      base[i * 3 + 1] = p.y;
      base[i * 3 + 2] = p.z;
      seeds[i * 3] = Math.random() * Math.PI * 2;
      seeds[i * 3 + 1] = 0.05 + Math.random() * 0.2;
      seeds[i * 3 + 2] = 1 + Math.random() * 3;
    });
    return { base, seeds };
  }, [curve]);

  const material = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(234,255,244,1)");
    g.addColorStop(0.35, "rgba(125,255,196,0.55)");
    g.addColorStop(1, "rgba(47,229,143,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    return new THREE.PointsMaterial({
      size: 0.22,
      map: new THREE.CanvasTexture(c),
      color: hue,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }, [hue]);

  const positions = useMemo(() => base.slice(), [base]);

  useFrame(({ clock }) => {
    const pts = ref.current;
    if (!pts) return;
    const attr = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    for (let i = 0; i < COUNT; i += 1) {
      const ph = seeds[i * 3];
      const amp = seeds[i * 3 + 1];
      const sp = seeds[i * 3 + 2];
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const len = Math.hypot(bx, by) || 1;
      const off = Math.sin(t * sp + ph) * amp;
      attr.setXYZ(
        i,
        bx + (bx / len) * off,
        by + (by / len) * off,
        Math.sin(t * sp * 0.7 + ph) * 0.14,
      );
    }
    attr.needsUpdate = true;
    material.opacity = 0.6 + Math.sin(t * 3) * 0.2;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <primitive object={material} attach="material" />
    </points>
  );
}

/* ── Floating runes pinned along the frame ────────────────────── */
function Runes({
  points,
  hue,
  active,
}: {
  points: THREE.Vector3[];
  hue: string;
  active: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const glyphs = useMemo(() => {
    const chars = ["ᛉ", "ᚠ", "ᛟ", "ᚱ", "ᛝ", "ᛞ", "ᛗ", "ᛒ", "ᚹ", "ᛊ", "ᚦ", "ᛖ"];
    return chars;
  }, []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.children.forEach((child, i) => {
      child.position.z = 0.42 + Math.sin(clock.elapsedTime * 0.8 + i) * 0.16;
      const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.opacity = active ? 0.95 : 0.5 + Math.sin(clock.elapsedTime * 1.6 + i) * 0.25;
    });
  });

  return (
    <group ref={ref}>
      {points.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, 0.42]}>
          <planeGeometry args={[0.85, 0.85]} />
          <meshBasicMaterial
            color={hue}
            transparent
            opacity={0.7}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            map={runeTexture(glyphs[i % glyphs.length])}
          />
        </mesh>
      ))}
    </group>
  );
}

const runeCache = new Map<string, THREE.Texture>();
function runeTexture(char: string): THREE.Texture {
  const cached = runeCache.get(char);
  if (cached) return cached;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 64, 64);
  ctx.strokeStyle = "rgba(234,255,244,1)";
  ctx.lineWidth = 3;
  ctx.font = "44px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeText(char, 32, 34);
  const tex = new THREE.CanvasTexture(c);
  runeCache.set(char, tex);
  return tex;
}

/* ── Energy arcs (lightning crossing the doorway) ────────────── */
function Arcs({ radius, hue, active }: { radius: number; hue: string; active: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const arcs = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) => ({
        seed: i * 17.3,
        angle: (i / 5) * Math.PI * 2,
      })),
    [],
  );

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.children.forEach((child, i) => {
      const arc = arcs[i];
      if (!arc) return;
      const flicker = Math.sin(t * (3 + i) + arc.seed) > (active ? -0.2 : 0.55);
      child.visible = flicker;
      if (flicker) {
        child.rotation.z = arc.angle + Math.sin(t * 0.7 + arc.seed) * 0.3;
        const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
        mat.opacity = 0.5 + Math.random() * 0.5;
      }
    });
  });

  return (
    <group ref={ref}>
      {arcs.map((a, i) => (
        <mesh key={i} rotation={[0, 0, a.angle]} position={[0, 0, 0]}>
          <planeGeometry args={[radius * 2, 0.14]} />
          <meshBasicMaterial
            color={hue}
            transparent
            opacity={0.8}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            map={arcTexture(a.seed)}
          />
        </mesh>
      ))}
    </group>
  );
}

const arcCache = new Map<number, THREE.Texture>();
function arcTexture(seed: number): THREE.Texture {
  const cached = arcCache.get(seed);
  if (cached) return cached;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 16;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 16);
  ctx.strokeStyle = "rgba(234,255,244,1)";
  ctx.lineWidth = 2;
  ctx.shadowColor = "rgba(125,255,196,1)";
  ctx.shadowBlur = 6;
  ctx.beginPath();
  let x = 0;
  ctx.moveTo(0, 8);
  while (x < 256) {
    x += 8 + Math.random() * 18;
    ctx.lineTo(Math.min(x, 256), 8 + (Math.random() - 0.5) * 12);
  }
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  arcCache.set(seed, tex);
  return tex;
}

/* ── Vertical light-shaft texture ────────────────────────────── */
let _shaft: THREE.Texture | null = null;
function shaftTexture(): THREE.Texture {
  if (_shaft) return _shaft;
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const hg = ctx.createLinearGradient(0, 0, 32, 0);
  hg.addColorStop(0, "rgba(255,255,255,0)");
  hg.addColorStop(0.5, "rgba(255,255,255,1)");
  hg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, 32, 256);
  ctx.globalCompositeOperation = "destination-in";
  const vg = ctx.createLinearGradient(0, 0, 0, 256);
  vg.addColorStop(0, "rgba(255,255,255,0)");
  vg.addColorStop(0.35, "rgba(255,255,255,0.9)");
  vg.addColorStop(0.82, "rgba(255,255,255,0.5)");
  vg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 32, 256);
  _shaft = new THREE.CanvasTexture(c);
  return _shaft;
}

/* ── Floor spill — brightest at the threshold, fading outward ── */
let _spill: THREE.Texture | null = null;
function spillTexture(): THREE.Texture {
  if (_spill) return _spill;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  // canvas top row = v=1 = nearest the doorway (flipY)
  const vg = ctx.createLinearGradient(0, 0, 0, 256);
  vg.addColorStop(0, "rgba(255,255,255,1)");
  vg.addColorStop(0.4, "rgba(255,255,255,0.55)");
  vg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 64, 256);
  ctx.globalCompositeOperation = "destination-in";
  const hg = ctx.createLinearGradient(0, 0, 64, 0);
  hg.addColorStop(0, "rgba(255,255,255,0)");
  hg.addColorStop(0.25, "rgba(255,255,255,0.9)");
  hg.addColorStop(0.5, "rgba(255,255,255,1)");
  hg.addColorStop(0.75, "rgba(255,255,255,0.9)");
  hg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, 64, 256);
  _spill = new THREE.CanvasTexture(c);
  return _spill;
}

/* ── Hanging vine frame — foliage draping the doorway (image 2) ─ */
const portalVineMat = new THREE.MeshStandardMaterial({
  color: "#1c3a2b",
  emissive: "#1d6a4b",
  emissiveIntensity: 0.16,
  roughness: 0.86,
});
const portalLeafGeo = (() => {
  const g = new THREE.SphereGeometry(0.16, 6, 5);
  g.scale(1, 0.3, 1.8);
  return g;
})();

function VineFrame({ curve }: { curve: THREE.CatmullRomCurve3 }) {
  const group = useMemo(() => {
    const rand = (() => {
      let a = 9127;
      return () => {
        a = (a * 16807) % 2147483647;
        return a / 2147483647;
      };
    })();
    const g = new THREE.Group();

    // 1. two thick vines creeping along the frame itself (just outside it)
    for (let v = 0; v < 2; v += 1) {
      const off = 0.16 + v * 0.22;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i += 1) {
        const t = i / 64;
        const p = curve.getPointAt(t);
        // push outward from the doorway centre
        const dir = new THREE.Vector3(p.x, p.y - (FLOOR_Y + TOP_Y) / 2, 0);
        if (dir.lengthSq() < 0.001) dir.set(0, 1, 0);
        dir.normalize();
        pts.push(
          new THREE.Vector3(
            p.x + dir.x * off + Math.sin(t * 26 + v * 3) * 0.07,
            p.y + dir.y * off,
            0.1 + Math.cos(t * 20 + v) * 0.06,
          ),
        );
      }
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, "centripetal"), 140, 0.075 - v * 0.02, 5, true),
        portalVineMat,
      );
      g.add(tube);
      // leaf tufts sprouting off the vine
      for (let k = 0; k < 18; k += 1) {
        const t = k / 18 + rand() * 0.02;
        const p = curve.getPointAt(t % 1);
        const dir = new THREE.Vector3(p.x, p.y - (FLOOR_Y + TOP_Y) / 2, 0).normalize();
        const leaf = new THREE.Mesh(portalLeafGeo, portalVineMat);
        leaf.position.set(
          p.x + dir.x * (off + 0.3) + (rand() - 0.5) * 0.2,
          p.y + dir.y * (off + 0.3) + (rand() - 0.5) * 0.2,
          -0.06 + rand() * 0.14,
        );
        leaf.scale.setScalar(0.7 + rand() * 1.3);
        leaf.rotation.set(rand() * 3, rand() * 3, rand() * 3);
        g.add(leaf);
      }
    }

    // 2. short strands just cresting the top edge, barely entering the light
    const topY = TOP_Y;
    const hw = DOOR_HW;
    for (let i = 0; i < 9; i += 1) {
      const x = -hw + (i / 8) * hw * 2 + (rand() - 0.5) * 0.4;
      const len = 0.4 + rand() * 1.3;
      const sway = (rand() - 0.5) * 0.7;
      const pts: THREE.Vector3[] = [];
      for (let j = 0; j <= 6; j += 1) {
        const t = j / 6;
        pts.push(
          new THREE.Vector3(
            x + Math.sin(t * 3.2 + sway * 5) * 0.18 * t,
            topY + 0.3 - t * len,
            -0.05 + Math.cos(t * 2.6 + sway * 4) * 0.08,
          ),
        );
      }
      const strand = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.035, 4, false),
        portalVineMat,
      );
      g.add(strand);
      const leaf = new THREE.Mesh(portalLeafGeo, portalVineMat);
      leaf.position.copy(pts[4]);
      leaf.scale.setScalar(0.7 + rand() * 0.8);
      leaf.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      g.add(leaf);
    }

    // 3. mossy foliage crowning the top edge, kept outside the light
    for (let i = 0; i < 14; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const along = rand();
      const x = side * (hw + 0.1 + rand() * 0.6);
      const y = FLOOR_Y + (TOP_Y - FLOOR_Y) * (0.5 + along * 0.55);
      const blob = new THREE.Mesh(portalLeafGeo, portalVineMat);
      blob.position.set(x, Math.min(y, TOP_Y + 0.4), -0.1 + rand() * 0.2);
      blob.scale.setScalar(1.4 + rand() * 2.2);
      blob.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      g.add(blob);
    }
    return g;
  }, [curve]);

  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.rotation.z = Math.sin(t * 0.5) * 0.008;
  });

  return <primitive ref={ref} object={group} />;
}

/* ── Weathered stone surround for every gateway ──────────────── */
let _portalMasonry: { stone: THREE.BufferGeometry; metal: THREE.BufferGeometry } | null = null;
function portalMasonry() {
  if (_portalMasonry) return _portalMasonry;
  const stoneParts: THREE.BufferGeometry[] = [];
  const metalParts: THREE.BufferGeometry[] = [];
  const add = (
    arr: THREE.BufferGeometry[],
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new THREE.Vector3(1, 1, 1),
      ),
    );
    arr.push(g);
  };
  const cx = DOOR_HW + 0.8;
  const cy = (FLOOR_Y + TOP_Y) / 2;

  // plinths and pier shafts
  for (const s of [-1, 1]) {
    add(stoneParts, 2.2, 1.1, 2.7, s * cx, FLOOR_Y + 0.55, 0);
    add(stoneParts, 1.5, PH * 0.8, 1.5, s * cx, cy + 0.2, 0);
    add(stoneParts, 2.0, 0.55, 1.9, s * cx, TOP_Y + 0.18, 0);
    add(metalParts, 1.68, 0.26, 1.68, s * cx, FLOOR_Y + 1.6, 0);
    add(metalParts, 1.68, 0.26, 1.68, s * cx, cy, 0);
    add(metalParts, 1.68, 0.26, 1.68, s * cx, TOP_Y - 0.35, 0);
  }
  // cornice and lintel
  add(stoneParts, DOOR_HW * 2 + 4.0, 1.0, 1.9, 0, TOP_Y + 0.98, 0);
  add(stoneParts, DOOR_HW * 2 + 3.0, 0.7, 1.6, 0, TOP_Y + 1.75, 0);
  add(metalParts, PW + 4.1, 0.18, 1.95, 0, TOP_Y + 0.45, 0);
  // corbels
  for (const s of [-1, 1]) {
    add(stoneParts, 0.5, 0.7, 1.2, s * (DOOR_HW + 0.15), TOP_Y + 0.15, 0.2);
    add(stoneParts, 0.5, 0.7, 1.2, s * (DOOR_HW * 0.55), TOP_Y + 0.15, 0.2);
  }
  // floating stone threshold slab
  add(stoneParts, PW + 2.6, 0.55, 3.4, 0, FLOOR_Y - 0.28, -0.2);

  const stone = mergeGeometries(stoneParts, false) ?? new THREE.BufferGeometry();
  const metal = mergeGeometries(metalParts, false) ?? new THREE.BufferGeometry();
  stoneParts.forEach((g) => g.dispose());
  metalParts.forEach((g) => g.dispose());
  _portalMasonry = { stone, metal };
  return _portalMasonry;
}

function PortalStonework() {
  const geo = useMemo(() => portalMasonry(), []);
  return (
    <group>
      <mesh geometry={geo.stone} material={stoneMat} castShadow receiveShadow />
      <mesh geometry={geo.metal} material={metalMat} castShadow />
    </group>
  );
}

/* ── Wet ground at the threshold — real reflections + light glints ─ */
function WetPuddle({ y, hue }: { y: number; hue: string }) {
  const normal = useMemo(() => {
    const t = waterNormalMap().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(5, 3);
    t.needsUpdate = true;
    return t;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    normal.offset.x = Math.sin(t * 0.05) * 0.04 + t * 0.003;
    normal.offset.y = Math.cos(t * 0.04) * 0.03 + t * 0.002;
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 2.5]} receiveShadow>
      <planeGeometry args={[PW * 1.12, 5.2]} />
      <meshStandardMaterial
        color="#04120d"
        roughness={0.13}
        metalness={0.72}
        normalMap={normal}
        normalScale={new THREE.Vector2(0.3, 0.3)}
        envMapIntensity={1.25}
        emissive={hue}
        emissiveIntensity={0.045}
      />
    </mesh>
  );
}

/* ── Single portal — a rectangle of light standing in the world ─ */
export type PortalProps = {
  region: RegionId;
  position: Vec3;
  scale?: number;
  revealed?: boolean;
  onSelect: (region: RegionId) => void;
  onHover?: (region: RegionId | null) => void;
  /** dim non-focused portals while a choice is pending */
  dimmed?: boolean;
  /** world height of the floor the doorway stands on (drives the reflection) */
  floorY?: number;
};

export function Portal({
  region,
  position,
  scale = 1,
  revealed = true,
  onSelect,
  onHover,
  dimmed = false,
  floorY,
}: PortalProps) {
  const def = REGIONS[region];
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const surfaceMat = useRef<THREE.ShaderMaterial>(null);
  const mirrorMat = useRef<THREE.ShaderMaterial>(null);
  const ringMat = useRef<THREE.ShaderMaterial>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const activeRef = useRef(0);

  const hue = useMemo(() => new THREE.Color(def.hue), [def.hue]);

  const surfaceUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uActive: { value: 0 },
      uHue: { value: hue },
      uSeed: { value: region.length * 3.7 },
      uAspect: { value: ASPECT },
      uMirror: { value: 0 },
    }),
    [hue, region],
  );
  const mirrorUniforms = useMemo(
    () => ({ ...surfaceUniforms, uMirror: { value: 1 } }),
    [surfaceUniforms],
  );
  const ringUniforms = useMemo(
    () => ({ uTime: { value: 0 }, uActive: { value: 0 }, uHue: { value: hue } }),
    [hue],
  );

  const curve = useMemo(() => doorCurve(), []);
  const frameGeo = useMemo(() => new THREE.TubeGeometry(curve, 140, 0.17, 8, true), [curve]);
  const innerGeo = useMemo(() => new THREE.TubeGeometry(curve, 140, 0.055, 6, true), [curve]);

  const runePoints = useMemo(() => {
    const pts = curve.getSpacedPoints(30);
    const picked: THREE.Vector3[] = [];
    for (let i = 0; i < pts.length; i += 2) {
      if (pts[i].y > FLOOR_Y + 0.5) picked.push(pts[i]);
    }
    return picked.slice(0, 12);
  }, [curve]);

  // reflection quad sits on the floor (or just under a floating doorway)
  const quadY = useMemo(() => {
    if (floorY === undefined) return FLOOR_Y - 0.12;
    return (floorY - position[1]) / scale + 0.07;
  }, [floorY, position, scale]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const target = hovered && revealed ? 1 : 0;
    activeRef.current = THREE.MathUtils.damp(activeRef.current, target, 4, delta);

    if (surfaceMat.current) {
      surfaceMat.current.uniforms.uTime.value = t;
      surfaceMat.current.uniforms.uActive.value = activeRef.current;
    }
    if (mirrorMat.current) {
      mirrorMat.current.uniforms.uTime.value = t;
      mirrorMat.current.uniforms.uActive.value = activeRef.current;
    }
    if (ringMat.current) {
      ringMat.current.uniforms.uTime.value = t;
      ringMat.current.uniforms.uActive.value = activeRef.current;
    }
    if (innerRef.current) {
      const m = innerRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.3 + activeRef.current * 0.5 + Math.sin(t * 2.2) * 0.12;
    }
    if (groupRef.current) {
      const s = scale * (1 + activeRef.current * 0.04);
      groupRef.current.scale.setScalar(s);
      groupRef.current.position.y = position[1] + Math.sin(t * 0.6 + position[0]) * 0.1;
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!revealed) return;
    setHovered(true);
    onHover?.(region);
    document.body.style.cursor = "pointer";
  };
  const handleOut = () => {
    setHovered(false);
    onHover?.(null);
    document.body.style.cursor = "";
  };
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!revealed) return;
    onSelect(region);
  };

  if (!revealed) return null;

  return (
    <group
      ref={groupRef}
      position={position}
      visible={!dimmed}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      {/* ancient masonry surround */}
      <PortalStonework />

      {/* wet flagstones pooled at the threshold */}
      <WetPuddle y={quadY - 0.012} hue={def.hue} />

      {/* the gateway casts real emerald light on its own stone */}
      <pointLight
        position={[0, FLOOR_Y + 2.4, 2.6]}
        color={def.hue}
        intensity={hovered ? 34 : 22}
        distance={24}
        decay={2}
      />

      {/* particle-light surface, rectangle-masked */}
      <mesh>
        <planeGeometry args={[PW, PH]} />
        <shaderMaterial
          ref={surfaceMat}
          vertexShader={portalSurfaceVertex}
          fragmentShader={portalSurfaceFragment}
          uniforms={surfaceUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* glowing door frame */}
      <mesh geometry={frameGeo}>
        <shaderMaterial
          ref={ringMat}
          vertexShader={portalSurfaceVertex}
          fragmentShader={ringFragment}
          uniforms={ringUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {/* inset counter-pulsing line */}
      <mesh ref={innerRef} geometry={innerGeo} scale={[0.955, 0.962, 1]}>
        <meshBasicMaterial
          color={def.hue}
          transparent
          opacity={0.4}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* twinkling particles along the frame */}
      <FrameParticles curve={curve} hue={def.hue} />

      {/* hanging vines + foliage framing the doorway (image 2) */}
      <VineFrame curve={curve} />

      <Runes points={runePoints} hue={def.hue} active={hovered} />
      <Arcs radius={3.6} hue={def.hue} active={hovered} />

      {/* light shaft rising above the doorway */}
      <mesh position={[0, TOP_Y + 6.4, -0.3]}>
        <planeGeometry args={[3.4, 15]} />
        <meshBasicMaterial
          color={def.hue}
          map={shaftTexture()}
          transparent
          opacity={0.32}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* bright threshold line */}
      <mesh position={[0, FLOOR_Y + 0.12, 0.2]}>
        <planeGeometry args={[DOOR_HW * 2, 0.5]} />
        <meshBasicMaterial
          color="#eafff4"
          transparent
          opacity={0.72}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* light spilling out of the doorway onto the floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y + 0.14, 2.6]} scale={[1.25, 1, 1]}>
        <planeGeometry args={[DOOR_HW * 1.9, 5.0]} />
        <meshBasicMaterial
          color={def.hue}
          map={spillTexture()}
          transparent
          opacity={0.26}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* reflection of the doorway spilled on the floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, quadY, 2.2]}>
        <planeGeometry args={[PW * 1.05, PH * 0.6]} />
        <shaderMaterial
          ref={mirrorMat}
          vertexShader={portalSurfaceVertex}
          fragmentShader={portalSurfaceFragment}
          uniforms={mirrorUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* glow pool under the threshold */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y + 0.16, 1.2]} scale={[1.5, 1.15, 1]}>
        <circleGeometry args={[3.8, 40]} />
        <meshBasicMaterial
          color={def.hue}
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {/* hot core of the pool */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y + 0.18, 0.5]} scale={[1.4, 1, 1]}>
        <circleGeometry args={[2.0, 32]} />
        <meshBasicMaterial
          color="#eafff4"
          transparent
          opacity={0.22}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* invisible generous hit target */}
      <mesh visible={false}>
        <planeGeometry args={[PW, PH]} />
        <meshBasicMaterial />
      </mesh>
    </group>
  );
}

/* ── Hub portal arrangement ──────────────────────────────────── */
export function HubPortals({
  onSelect,
  onHover,
  archiveRevealed,
}: {
  onSelect: (region: RegionId) => void;
  onHover: (region: RegionId | null) => void;
  archiveRevealed: boolean;
}) {
  const main: RegionId[] = ["story", "skills", "projects", "experience", "contact"];
  const positions: Vec3[] = [
    [-23, 3.4, -13],
    [-11.5, 3.9, -9.5],
    [0, 4.2, -8],
    [11.5, 3.9, -9.5],
    [23, 3.4, -13],
  ];
  const hubFloor = floorYFor("hub");
  return (
    <group>
      {main.map((region, i) => (
        <Portal
          key={region}
          region={region}
          position={positions[i]}
          scale={0.92}
          floorY={hubFloor}
          onSelect={onSelect}
          onHover={onHover}
        />
      ))}
      {archiveRevealed && (
        <Portal
          region="archive"
          position={[0, 13.5, -22]}
          scale={0.7}
          onSelect={onSelect}
          onHover={onHover}
        />
      )}
    </group>
  );
}

/* ── Destination gate (inside each region) ───────────────────── */
export function RegionGate({
  region,
  onSelect,
}: {
  region: RegionId;
  onSelect: (region: RegionId) => void;
}) {
  const def = REGIONS[region];
  // Put the return gate beyond the subject, on the far side from the arrival
  // camera. A fixed +Z offset would land it between camera and subject for the
  // regions whose approach runs from -Z to +Z (Story, Contact), blowing out the
  // frame with the portal surface at a few metres.
  const dx = def.center[0] - def.camPos[0];
  const dz = def.center[2] - def.camPos[2];
  const len = Math.hypot(dx, dz) || 1;
  const back: Vec3 = [
    def.center[0] + (dx / len) * 22,
    def.center[1] + 1,
    def.center[2] + (dz / len) * 22,
  ];
  return (
    <group>
      {/* return gate — smaller, behind the content */}
      <Portal
        region="hub"
        position={back}
        scale={0.62}
        floorY={floorYFor(region)}
        onSelect={() => onSelect("hub")}
      />
      <ReturnLabel position={[back[0], back[1] + 6.4, back[2]]} />
    </group>
  );
}

function ReturnLabel({ position }: { position: Vec3 }) {
  const ref = useRef<THREE.Sprite>(null);
  useFrame(({ camera, clock }) => {
    if (!ref.current) return;
    ref.current.quaternion.copy(camera.quaternion);
    ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 0.9) * 0.18;
  });
  return (
    <sprite ref={ref} position={position} scale={[9, 2.2, 1]}>
      <spriteMaterial
        map={labelTexture("RETURN TO CROSSROADS")}
        transparent
        opacity={0.92}
        depthWrite={false}
      />
    </sprite>
  );
}

const labelCache = new Map<string, THREE.Texture>();
export function labelTexture(text: string): THREE.Texture {
  const cached = labelCache.get(text);
  if (cached) return cached;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = "rgba(4,18,12,0.72)";
  ctx.strokeStyle = "rgba(99,245,180,0.85)";
  ctx.lineWidth = 4;
  const w = 900;
  const h = 130;
  const x = (c.width - w) / 2;
  const y = (c.height - h) / 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#eafff4";
  ctx.font = "700 62px 'Space Grotesk', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.letterSpacing = "6px";
  ctx.fillText(text, c.width / 2, c.height / 2 + 3);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  labelCache.set(text, tex);
  return tex;
}
