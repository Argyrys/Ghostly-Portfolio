// The Realm's physical world — procedural, instanced, quality-scaled.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  REGIONS,
  QUALITY_PRESETS,
  HUB_FLOOR_Y,
  HUB_PORTAL_POSITIONS,
  floorYFor,
  type QualityTier,
  type Vec3,
} from "./config";
import {
  stoneMat,
  rockMat,
  rockDarkMat,
  barkMat,
  foliageMat,
  metalMat,
  mossMat,
} from "./materials";
import {
  CathedralRuin,
  Arcade,
  StonePath,
  MountainRange,
  ReflectivePool,
  RubbleField,
} from "./Ruins";

/* ── Deterministic pseudo-random ─────────────────────────────── */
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

/* ── Shared materials (module-level → one per material) ──────── */
const silhouetteMat = new THREE.MeshBasicMaterial({
  color: "#04100b",
  fog: true,
});
const treeMat = foliageMat;
const trunkMat = barkMat;
const floorMat = mossMat;
const tallTrunkMat = barkMat;
const canopyMat = foliageMat;
const cableMat = metalMat;

/* ── Island: cragged cone below + mossy cap above ────────────── */
type IslandSpec = { pos: Vec3; scale: number; seed: number; rot: number };

function buildIslands(count: number, rand: () => number): IslandSpec[] {
  const specs: IslandSpec[] = [];
  // Ring around the hub + scattered through each region corridor.
  const anchors: Vec3[] = [
    [0, 0, -30],
    [-40, -6, -70],
    [46, 4, -95],
    [0, 6, -165],
    [130, 2, -30],
    [118, 8, -95],
    [70, -10, 155],
    [34, -2, 118],
    [-130, 4, 40],
    [-118, 12, 105],
    [-90, -10, -145],
    [-52, -4, -120],
    [0, 20, 215],
    [-30, 16, 178],
    [46, 24, 186],
    [0, 58, -60],
    [-70, 44, -20],
    [86, 40, 30],
  ];
  for (let i = 0; i < count; i += 1) {
    const anchor = anchors[i % anchors.length];
    const spread = 34;
    specs.push({
      pos: [
        anchor[0] + (rand() - 0.5) * spread * 2,
        anchor[1] + (rand() - 0.5) * 26,
        anchor[2] + (rand() - 0.5) * spread * 2,
      ],
      scale: 3 + rand() * 9,
      seed: Math.floor(rand() * 1e6),
      rot: rand() * Math.PI * 2,
    });
  }
  return specs;
}

function Island({ spec }: { spec: IslandSpec }) {
  const ref = useRef<THREE.Group>(null);
  const baseY = spec.pos[1];
  const phase = (spec.seed % 1000) / 1000;

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    // islands that sink into the floor barely bob — they read as ground mounds
    const grounded = spec.pos[1] - spec.scale * 1.9 < 0;
    const amp = grounded ? 0.12 : 0.9;
    ref.current.position.y = baseY + Math.sin(t * 0.24 + phase * 6.28) * amp;
    ref.current.rotation.y = spec.rot + Math.sin(t * 0.05 + phase * 6.28) * 0.05;
  });

  return (
    <group ref={ref} position={spec.pos}>
      {/* crag body — faceted, weathered rock */}
      <mesh material={rockMat} scale={[1, 1.55, 1]} castShadow receiveShadow>
        <icosahedronGeometry args={[spec.scale, 2]} />
      </mesh>
      <mesh material={rockDarkMat} position={[0, -spec.scale * 1.35, 0]} scale={[0.7, 1.7, 0.7]} castShadow>
        <icosahedronGeometry args={[spec.scale, 1]} />
      </mesh>
      {/* mossy cap */}
      <mesh material={treeMat} position={[0, spec.scale * 1.02, 0]} scale={[1.05, 0.22, 1.05]} castShadow receiveShadow>
        <icosahedronGeometry args={[spec.scale, 1]} />
      </mesh>
      {/* small spires */}
      <mesh
        material={stoneMat}
        position={[spec.scale * 0.5, spec.scale * 1.3, -spec.scale * 0.2]}
        scale={0.4}
        castShadow
      >
        <coneGeometry args={[1, 4, 5]} />
      </mesh>
      <mesh
        material={stoneMat}
        position={[-spec.scale * 0.42, spec.scale * 1.24, spec.scale * 0.3]}
        scale={0.3}
        castShadow
      >
        <coneGeometry args={[1, 4, 5]} />
      </mesh>
    </group>
  );
}

/* ── Ruined tower — broken, tilted, glowing windows ──────────── */
function RuinedTower({
  pos,
  height,
  tilt,
  seed,
}: {
  pos: Vec3;
  height: number;
  tilt: number;
  seed: number;
}) {
  const rand = useMemo(() => mulberry(seed), [seed]);
  const segments = useMemo(() => {
    const out: { y: number; scale: number; broken: boolean; rot: number }[] = [];
    let y = 0;
    for (let i = 0; i < 7; i += 1) {
      const h = height * (0.1 + rand() * 0.07);
      out.push({ y: y + h / 2, scale: 1 - i * 0.07, broken: i > 4 && rand() > 0.5, rot: rand() * 0.4 });
      y += h;
      if (y > height) break;
    }
    return out;
  }, [height, rand]);

  return (
    <group position={pos} rotation={[0, seed % 6, tilt]}>
      <mesh material={rockDarkMat}>
        <cylinderGeometry args={[2.4, 3.4, 1.6, 6]} />
      </mesh>
      {segments.map((s, i) => (
        <group key={i} position={[0, s.y, 0]} rotation={[s.broken ? 0.16 : 0, s.rot, s.broken ? 0.12 : 0]}>
          <mesh material={stoneMat}>
            <cylinderGeometry args={[2 * s.scale, 2.2 * s.scale, height * 0.11, 6]} />
          </mesh>
          {i % 2 === 0 && (
            <mesh position={[0, 0, 2.1 * s.scale]} material={windowMat}>
              <planeGeometry args={[0.5, 1.1]} />
            </mesh>
          )}
        </group>
      ))}
      {/* broken crown */}
      <mesh material={stoneMat} position={[0, height * 0.86, 0]} rotation={[0.4, 0.6, 0.2]}>
        <coneGeometry args={[1.7, 3, 5]} />
      </mesh>
    </group>
  );
}

const windowMat = new THREE.MeshBasicMaterial({
  color: "#57f5b0",
  transparent: true,
  opacity: 0.45,
  side: THREE.DoubleSide,
});

/* ── Spectral forest — instanced trunks + layered crowns ─────── */
function SpectralForest({ center, count, radius }: { center: Vec3; count: number; radius: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);

  const { crowns, trunks } = useMemo(() => {
    const rand = mulberry(center[0] * 31 + center[2] * 7 + 991);
    const crowns: THREE.Matrix4[] = [];
    const trunks: THREE.Matrix4[] = [];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const baseY = center[1] - 3;
    for (let i = 0; i < count; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * radius;
      const h = 7 + rand() * 14;
      const w = 0.45 + rand() * 0.8;
      const x = center[0] + Math.cos(a) * r;
      const z = center[2] + Math.sin(a) * r;
      p.set(x, baseY + h * 0.42, z);
      q.setFromEuler(new THREE.Euler(0, rand() * 6.28, (rand() - 0.5) * 0.12));
      s.set(w * 0.62, h * 0.84, w * 0.62);
      trunks.push(m.compose(p, q, s).clone());
      for (let k = 0; k < 2; k += 1) {
        p.set(x + (rand() - 0.5) * 2.6, baseY + h * (0.8 + k * 0.17), z + (rand() - 0.5) * 2.6);
        q.setFromEuler(new THREE.Euler(rand() * 0.5, rand() * 6.28, rand() * 0.5));
        const cw = w * (7 - k * 2.2);
        s.set(cw, cw * 0.46, cw);
        crowns.push(m.compose(p, q, s).clone());
      }
    }
    return { crowns, trunks };
  }, [center, count, radius]);

  useFrame(({ clock }) => {
    treeMat.emissiveIntensity = 0.12 + Math.sin(clock.elapsedTime * 0.7) * 0.045;
  });

  return (
    <group>
      <instancedMesh
        ref={meshRef}
        args={[undefined, undefined, crowns.length]}
        material={treeMat}
        onUpdate={(self) => {
          crowns.forEach((m, i) => self.setMatrixAt(i, m));
          self.instanceMatrix.needsUpdate = true;
        }}
      >
        <icosahedronGeometry args={[1, 1]} />
      </instancedMesh>
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, trunks.length]}
        material={trunkMat}
        onUpdate={(self) => {
          trunks.forEach((m, i) => self.setMatrixAt(i, m));
          self.instanceMatrix.needsUpdate = true;
        }}
      >
        <cylinderGeometry args={[0.7, 1, 1, 8]} />
      </instancedMesh>
    </group>
  );
}

/* ── Glowing energy river — flowing ribbon ───────────────────── */
function EnergyRiver({
  points,
  width = 2.4,
}: {
  points: Vec3[];
  width?: number;
}) {
  const { geometry, uniforms } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const geo = new THREE.TubeGeometry(curve, 90, width, 8, false);
    const uniforms = {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color("#0f9c66") },
      uColorB: { value: new THREE.Color("#63f5b4") },
    };
    return { geometry: geo, uniforms };
  }, [points, width]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vPos;
          void main() {
            vUv = uv;
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          varying vec2 vUv;
          varying vec3 vPos;
          void main() {
            float flow = sin(vUv.x * 46.0 - uTime * 3.4) * 0.5 + 0.5;
            float flow2 = sin(vUv.x * 17.0 - uTime * 1.7 + 1.7) * 0.5 + 0.5;
            float core = smoothstep(0.0, 0.5, sin(vUv.y * 3.14159));
            vec3 col = mix(uColorA, uColorB, flow * 0.7 + flow2 * 0.3);
            float alpha = core * (0.2 + flow * 0.3);
            gl_FragColor = vec4(col * (0.45 + flow * 0.45), alpha);
          }
        `,
      }),
    [uniforms],
  );

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <mesh geometry={geometry} material={material} frustumCulled={false} />
  );
}

/* ── Ghost entities — drifting spectral wisps ────────────────── */
function Ghosts({ count, center, radius }: { count: number; center: Vec3; radius: number }) {
  const ref = useRef<THREE.Group>(null);
  const seeds = useMemo(() => {
    const rand = mulberry(4242 + count);
    return Array.from({ length: count }, () => ({
      a: rand() * Math.PI * 2,
      r: radius * (0.4 + rand() * 0.6),
      y: center[1] + (rand() - 0.5) * 26,
      speed: 0.05 + rand() * 0.12,
      phase: rand() * 6.28,
      scale: 1 + rand() * 2.4,
      drift: 0.5 + rand() * 2,
    }));
  }, [count, center, radius]);

  useFrame(({ clock, camera }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.children.forEach((child, i) => {
      const s = seeds[i];
      if (!s) return;
      const a = s.a + t * s.speed;
      child.position.set(
        center[0] + Math.cos(a) * s.r,
        s.y + Math.sin(t * 0.5 + s.phase) * s.drift,
        center[2] + Math.sin(a) * s.r,
      );
      child.rotation.y = -a;
      const pulse = 0.75 + Math.sin(t * 1.3 + s.phase) * 0.25;
      child.scale.setScalar(s.scale * pulse);
      // Fade wisps that drift too close to the lens — a near additive
      // sprite would otherwise flood the frame with flat emerald.
      const d = Math.hypot(
        child.position.x - camera.position.x,
        child.position.y - camera.position.y,
        child.position.z - camera.position.z,
      );
      const mat = (child as THREE.Sprite).material as THREE.SpriteMaterial;
      mat.opacity = 0.24 * Math.min(1, Math.max(0, (d - 10) / 26));
    });
  });

  return (
    <group ref={ref}>
      {seeds.map((_, i) => (
        <sprite key={i}>
          <spriteMaterial
            color="#7dffc4"
            transparent
            opacity={0.24}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            map={ghostTexture()}
          />
        </sprite>
      ))}
    </group>
  );
}

let _ghostTex: THREE.Texture | null = null;
function ghostTexture(): THREE.Texture {
  if (_ghostTex) return _ghostTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 20, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(234,255,244,0.95)");
  g.addColorStop(0.4, "rgba(125,255,196,0.4)");
  g.addColorStop(1, "rgba(47,229,143,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  // wispy tail
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i += 1) {
    const yg = ctx.createRadialGradient(32, 40 + i * 5, 1, 32, 40 + i * 5, 16 - i * 2);
    yg.addColorStop(0, "rgba(125,255,196,0.25)");
    yg.addColorStop(1, "rgba(47,229,143,0)");
    ctx.fillStyle = yg;
    ctx.fillRect(0, 20, 64, 44);
  }
  _ghostTex = new THREE.CanvasTexture(c);
  return _ghostTex;
}

/* ── Floating debris rocks ───────────────────────────────────── */
function Debris({ count, tier }: { count: number; tier: QualityTier }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => {
    const rand = mulberry(777 + count);
    return Array.from({ length: count }, () => ({
      x: (rand() - 0.5) * 420,
      y: (rand() - 0.5) * 120 + 14,
      z: (rand() - 0.5) * 460,
      s: 0.3 + rand() * (tier === "low" ? 1.4 : 2.6),
      rx: rand() * 6.28,
      ry: rand() * 6.28,
      spin: (rand() - 0.5) * 0.5,
      bob: rand() * 6.28,
    }));
  }, [count, tier]);

  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    data.forEach((d, i) => {
      e.set(d.rx + t * d.spin * 0.3, d.ry + t * d.spin, 0);
      q.setFromEuler(e);
      p.set(d.x, d.y + Math.sin(t * 0.3 + d.bob) * 2, d.z);
      s.setScalar(d.s);
      mesh.setMatrixAt(i, m.compose(p, q, s));
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, data.length]} material={rockDarkMat} frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
    </instancedMesh>
  );
}

/* ── Distant megastructures — silhouettes in the fog ─────────── */
function DistantStructures() {
  const specs = useMemo(() => {
    const rand = mulberry(20260);
    return Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2 + rand() * 0.4;
      const dist = 260 + rand() * 190;
      return {
        pos: [Math.cos(a) * dist, -20 + rand() * 60, Math.sin(a) * dist] as Vec3,
        h: 60 + rand() * 150,
        w: 14 + rand() * 34,
        kind: rand() > 0.45 ? "spire" : "arch",
      };
    });
  }, []);

  return (
    <group>
      {specs.map((s, i) =>
        s.kind === "spire" ? (
          <mesh key={i} position={s.pos} material={silhouetteMat}>
            <coneGeometry args={[s.w, s.h, 4]} />
          </mesh>
        ) : (
          <group key={i} position={s.pos}>
            <mesh position={[-s.w * 0.7, s.h * 0.3, 0]} material={silhouetteMat}>
              <boxGeometry args={[s.w * 0.4, s.h * 0.6, s.w * 0.4]} />
            </mesh>
            <mesh position={[s.w * 0.7, s.h * 0.3, 0]} material={silhouetteMat}>
              <boxGeometry args={[s.w * 0.4, s.h * 0.6, s.w * 0.4]} />
            </mesh>
            <mesh position={[0, s.h * 0.6, 0]} rotation={[0, 0, Math.PI / 2]} material={silhouetteMat}>
              <cylinderGeometry args={[s.w * 0.5, s.w * 0.5, s.w * 1.5, 6, 1, true]} />
            </mesh>
          </group>
        ),
      )}
    </group>
  );
}

/* ── Broken bridge (experience region) ───────────────────────── */
function BrokenBridge() {
  const planks = useMemo(() => {
    const rand = mulberry(31415);
    return Array.from({ length: 16 }, (_, i) => ({
      x: -16 + i * 2.1,
      y: Math.sin(i * 0.4) * 0.6 - (i > 8 ? (i - 8) * 0.9 : 0),
      z: (rand() - 0.5) * 1.4,
      rot: (rand() - 0.5) * 0.5,
      tilt: (rand() - 0.5) * 0.6 + (i > 9 ? 0.5 : 0),
      missing: i === 9 || i === 12,
    }));
  }, []);
  const cables = useMemo(() => {
    const pts: Vec3[] = [];
    for (let i = 0; i <= 20; i += 1) {
      const t = i / 20;
      pts.push([-17 + t * 34, 5 - Math.sin(t * Math.PI) * 3.4 - (t > 0.5 ? (t - 0.5) * 6 : 0), 0]);
    }
    return pts;
  }, []);

  return (
    <group position={[-130, 12, 70]} rotation={[0, 0.5, 0]}>
      {planks
        .filter((p) => !p.missing)
        .map((p, i) => (
          <mesh key={i} position={[p.x, p.y, p.z]} rotation={[p.tilt * 0.3, p.rot * 0.2, p.tilt]} material={stoneMat} castShadow receiveShadow>
            <boxGeometry args={[1.9, 0.4, 3.4]} />
          </mesh>
        ))}
      {/* two surviving stone arches beneath the span */}
      {[
        { x: -11, y: -1.4 },
        { x: 3, y: -2.6 },
      ].map((a, i) => (
        <group key={i} position={[a.x, a.y, 0]}>
          <mesh material={stoneMat} castShadow receiveShadow>
            <torusGeometry args={[5.2, 0.85, 8, 28, Math.PI]} />
          </mesh>
          <mesh material={stoneMat} position={[-5.2, -6.2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.0, 1.5, 12.4, 7]} />
          </mesh>
          <mesh material={stoneMat} position={[5.2, -6.2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.0, 1.5, 12.4, 7]} />
          </mesh>
        </group>
      ))}
      {/* pylons */}
      <mesh position={[-18, 3, 0]} material={stoneMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.9, 1.5, 12, 8]} />
      </mesh>
      <mesh position={[17, -1, 0]} material={stoneMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.9, 1.5, 12, 8]} />
      </mesh>
      {/* sagging cables */}
      <mesh material={cableMat}>
        <tubeGeometry
          args={[
            new THREE.CatmullRomCurve3(cables.map((c) => new THREE.Vector3(c[0], c[1] + 4, 1.7))),
            40,
            0.08,
            5,
            false,
          ]}
        />
      </mesh>
      <mesh material={cableMat}>
        <tubeGeometry
          args={[
            new THREE.CatmullRomCurve3(cables.map((c) => new THREE.Vector3(c[0], c[1] + 4, -1.7))),
            40,
            0.08,
            5,
            false,
          ]}
        />
      </mesh>
    </group>
  );
}

/* ── Luminous dust (points) ──────────────────────────────────── */
function Dust({ count, tier }: { count: number; tier: QualityTier }) {
  const ref = useRef<THREE.Points>(null);
  const { positions, speeds } = useMemo(() => {
    const rand = mulberry(9091);
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (rand() - 0.5) * 440;
      positions[i * 3 + 1] = (rand() - 0.5) * 150 + 20;
      positions[i * 3 + 2] = (rand() - 0.5) * 480;
      speeds[i] = 0.2 + rand() * 0.9;
    }
    return { positions, speeds };
  }, [count]);

  const material = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(234,255,244,1)");
    g.addColorStop(0.3, "rgba(125,255,196,0.6)");
    g.addColorStop(1, "rgba(47,229,143,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    const tex = new THREE.CanvasTexture(c);
    return new THREE.PointsMaterial({
      size: tier === "low" ? 1.1 : 1.5,
      map: tex,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
  }, [tier]);

  useFrame(({ clock }) => {
    const pts = ref.current;
    if (!pts) return;
    const attr = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i += 1) {
      const y = attr.getY(i) + speeds[i] * 0.02;
      attr.setY(i, y > 130 ? -55 : y);
      attr.setX(i, attr.getX(i) + Math.sin(t * 0.2 + i) * 0.004);
    }
    attr.needsUpdate = true;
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

/* ── Forest floor — textured mossy ground ───────────────────── */
function ForestFloor({ center, radius }: { center: Vec3; radius: number }) {
  return (
    <mesh position={center} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[radius, 64]} />
      <primitive object={floorMat} attach="material" />
    </mesh>
  );
}

/* ── God rays — crossed light beams raking the mist ──────────── */
let _rayTex: THREE.Texture | null = null;
function rayTexture(): THREE.Texture {
  if (_rayTex) return _rayTex;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const hg = ctx.createLinearGradient(0, 0, 64, 0);
  hg.addColorStop(0, "rgba(255,255,255,0)");
  hg.addColorStop(0.5, "rgba(255,255,255,1)");
  hg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, 64, 512);
  ctx.globalCompositeOperation = "destination-in";
  const vg = ctx.createLinearGradient(0, 0, 0, 512);
  vg.addColorStop(0, "rgba(255,255,255,0)");
  vg.addColorStop(0.28, "rgba(255,255,255,0.85)");
  vg.addColorStop(0.75, "rgba(255,255,255,0.35)");
  vg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 64, 512);
  _rayTex = new THREE.CanvasTexture(c);
  return _rayTex;
}

type RaySpec = { pos: Vec3; h: number; w: number; rot: number; lean: number };

function GodRays({ tier }: { tier: QualityTier }) {
  const rays = useMemo<RaySpec[]>(() => {
    const hand: RaySpec[] = [
      // hero beam raking diagonally beside the crossroads (image 3)
      { pos: [-16, 30, -34], h: 74, w: 11, rot: 0.3, lean: 0.42 },
      { pos: [14, 26, -30], h: 58, w: 6.5, rot: -0.4, lean: -0.24 },
      { pos: [-40, 30, -70], h: 62, w: 6, rot: 1.1, lean: 0.2 },
      { pos: [52, 32, -84], h: 60, w: 5, rot: -0.9, lean: -0.16 },
      { pos: [108, 34, -58], h: 64, w: 6, rot: 0.6, lean: 0.12 },
      { pos: [76, 26, 118], h: 56, w: 5.5, rot: -0.5, lean: -0.14 },
      { pos: [-118, 34, 66], h: 64, w: 6.5, rot: 0.8, lean: 0.18 },
      { pos: [-84, 24, -110], h: 54, w: 5, rot: -0.2, lean: -0.1 },
      { pos: [-6, 44, 176], h: 66, w: 6, rot: 0.4, lean: 0.1 },
      { pos: [6, 46, -6], h: 62, w: 4.5, rot: -1.2, lean: -0.2 },
      { pos: [0, 96, -44], h: 70, w: 8, rot: 0.15, lean: 0.06 },
    ];
    return tier === "low" ? hand.slice(0, 4) : hand;
  }, [tier]);

  return (
    <group>
      {rays.map((r, i) => (
        <group key={i} position={r.pos} rotation={[0, r.rot, r.lean]}>
          <mesh>
            <planeGeometry args={[r.w, r.h]} />
            <meshBasicMaterial
              color="#63f5b4"
              map={rayTexture()}
              transparent
              opacity={0.1}
              depthWrite={false}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          {/* crossed plane so the beam reads from every angle */}
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[r.w, r.h]} />
            <meshBasicMaterial
              color="#63f5b4"
              map={rayTexture()}
              transparent
              opacity={0.07}
              depthWrite={false}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ── Cloud layer — slow drifting mist banks ──────────────────── */
let _cloudTex: THREE.Texture | null = null;
function cloudTexture(additive: boolean): THREE.Texture {
  if (additive && _cloudTex) return _cloudTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const rand = mulberry(additive ? 4242 : 1717);
  for (let i = 0; i < 14; i += 1) {
    const x = 24 + rand() * 80;
    const y = 34 + rand() * 60;
    const r = 16 + rand() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    if (additive) {
      g.addColorStop(0, "rgba(125,255,196,0.16)");
      g.addColorStop(1, "rgba(47,229,143,0)");
    } else {
      g.addColorStop(0, "rgba(12,36,28,0.55)");
      g.addColorStop(1, "rgba(8,24,18,0)");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  if (additive) _cloudTex = tex;
  return tex;
}

function CloudLayer({ tier }: { tier: QualityTier }) {
  const ref = useRef<THREE.Group>(null);
  const count = tier === "low" ? 10 : tier === "medium" ? 20 : 30;
  const banks = useMemo(() => {
    const rand = mulberry(5555);
    return Array.from({ length: count }, (_, i) => ({
      pos: [
        (rand() - 0.5) * 420,
        6 + rand() * 70,
        (rand() - 0.5) * 460,
      ] as Vec3,
      scale: 34 + rand() * 60,
      speed: 0.2 + rand() * 0.6,
      phase: rand() * 6.28,
      additive: i % 3 === 0,
    }));
  }, [count]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.children.forEach((child, i) => {
      const b = banks[i];
      if (!b) return;
      child.position.x = b.pos[0] + Math.sin(t * 0.03 * b.speed + b.phase) * 30;
      child.position.z = b.pos[2] + Math.cos(t * 0.025 * b.speed + b.phase) * 24;
      const s = b.scale * (1 + Math.sin(t * 0.2 + b.phase) * 0.06);
      child.scale.set(s, s * 0.55, 1);
    });
  });

  return (
    <group ref={ref}>
      {banks.map((b, i) => (
        <sprite key={i} position={b.pos}>
          <spriteMaterial
            map={cloudTexture(b.additive)}
            color={b.additive ? "#7dffc4" : "#0d2a20"}
            transparent
            opacity={b.additive ? 0.3 : 0.75}
            depthWrite={false}
            blending={b.additive ? THREE.AdditiveBlending : THREE.NormalBlending}
          />
        </sprite>
      ))}
    </group>
  );
}

/* ── Sky lightning — jagged bolts flickering between clouds ──── */
let _boltTex: THREE.Texture | null = null;
function boltTexture(): THREE.Texture {
  if (_boltTex) return _boltTex;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const rand = mulberry(9911);
  ctx.strokeStyle = "rgba(234,255,244,1)";
  ctx.lineWidth = 5;
  ctx.shadowColor = "rgba(125,255,196,1)";
  ctx.shadowBlur = 14;
  ctx.beginPath();
  let x = 32;
  let y = 0;
  ctx.moveTo(x, y);
  while (y < 512) {
    y += 24 + rand() * 46;
    x = 32 + (rand() - 0.5) * 44;
    ctx.lineTo(x, Math.min(y, 512));
  }
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  x = 32;
  y = 90;
  ctx.moveTo(x, y);
  while (y < 460) {
    y += 30 + rand() * 50;
    x += (rand() - 0.5) * 60;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  _boltTex = new THREE.CanvasTexture(c);
  return _boltTex;
}

function SkyLightning({ tier }: { tier: QualityTier }) {
  const ref = useRef<THREE.Group>(null);
  const bolts = useMemo(() => {
    const rand = mulberry(6161);
    const anchors: Vec3[] = [
      [-120, 90, -170],
      [150, 100, -120],
      [-40, 104, 220],
      [180, 96, 140],
      [-190, 92, 60],
      [30, 110, -230],
      [-150, 98, -40],
      [90, 106, 210],
    ];
    const n = tier === "low" ? 3 : tier === "medium" ? 6 : 8;
    return anchors.slice(0, n).map((pos, i) => ({
      pos,
      scale: 30 + rand() * 40,
      phase: rand() * 9,
      rate: 0.24 + rand() * 0.3,
      seed: i,
    }));
  }, [tier]);

  useFrame(({ camera, clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.children.forEach((child, i) => {
      const b = bolts[i];
      if (!b) return;
      child.quaternion.copy(camera.quaternion);
      // slow quiet stretches with brief crackling bursts
      const cycle = (t * b.rate + b.phase) % 7;
      const burst = cycle < 0.5 ? Math.sin(cycle * Math.PI * 6) > -0.2 : false;
      child.visible = burst;
      if (burst) {
        const mat = (child as THREE.Sprite).material as THREE.SpriteMaterial;
        mat.opacity = 0.35 + Math.random() * 0.5;
        const s = b.scale * (0.9 + Math.random() * 0.2);
        child.scale.set(s * 0.34, s, 1);
      }
    });
  });

  return (
    <group ref={ref}>
      {bolts.map((b, i) => (
        <sprite key={i} position={b.pos} visible={false}>
          <spriteMaterial
            map={boltTexture()}
            color="#b8ffe0"
            transparent
            opacity={0.7}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}

/* ── Shattered temple — broken ruins floating in the mist ────── */
function ShatteredTemple({ pos, rot, seed }: { pos: Vec3; rot: number; seed: number }) {
  const rand = useMemo(() => mulberry(seed), [seed]);
  const debris = useMemo(
    () =>
      Array.from({ length: 7 }, () => ({
        x: (rand() - 0.5) * 16,
        y: 2 + rand() * 12,
        z: (rand() - 0.5) * 16,
        s: 0.7 + rand() * 2.2,
        rx: rand() * 6.28,
        ry: rand() * 6.28,
        bob: rand() * 6.28,
      })),
    [rand],
  );
  const debrisRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!debrisRef.current) return;
    const t = clock.elapsedTime;
    debrisRef.current.children.forEach((child, i) => {
      const d = debris[i];
      if (!d) return;
      child.position.y = d.y + Math.sin(t * 0.4 + d.bob) * 0.7;
      child.rotation.y = d.ry + t * 0.1;
    });
  });

  return (
    <group position={pos} rotation={[0, rot, 0]}>
      {/* tilted foundation slab */}
      <mesh material={stoneMat} rotation={[0.12, 0, -0.09]} position={[0, 0, 0]}>
        <boxGeometry args={[16, 1.6, 12]} />
      </mesh>
      {/* broken columns */}
      {[
        [-6, 3.2, -4, 6.4, 0.06],
        [6, 2.4, -4, 4.8, -0.1],
        [-6, 1.9, 4, 3.8, -0.14],
        [6, 4.1, 4, 8.2, 0.05],
      ].map(([x, y, z, h, tilt], i) => (
        <group key={i} position={[x, y + 0.8, z]} rotation={[tilt, 0, tilt * 0.6]}>
          <mesh material={stoneMat}>
            <cylinderGeometry args={[0.85, 1.05, h, 7]} />
          </mesh>
          {/* broken top edge */}
          <mesh material={stoneMat} position={[0, h / 2 + 0.4, 0]} rotation={[0.3, 0.5, 0.2]}>
            <boxGeometry args={[1.4, 0.9, 1.4]} />
          </mesh>
        </group>
      ))}
      {/* fallen lintel resting across two columns */}
      <mesh material={stoneMat} position={[0, 6.4, -4]} rotation={[0.05, 0.08, 0.16]}>
        <boxGeometry args={[15, 1.2, 2]} />
      </mesh>
      {/* floating fragments */}
      <group ref={debrisRef}>
        {debris.map((d, i) => (
          <mesh key={i} material={stoneMat} position={[d.x, d.y, d.z]} rotation={[d.rx, d.ry, 0]} scale={d.s}>
            <dodecahedronGeometry args={[0.6, 0]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ── Dense tall forest — dark trunks + canopy (image 3) ──────── */
function TallForest({
  center,
  count,
  radius,
  seed,
  clear,
  clearR = 0,
}: {
  center: Vec3;
  count: number;
  radius: number;
  seed: number;
  clear?: Vec3;
  clearR?: number;
}) {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);

  const { trunkMats, crownMats } = useMemo(() => {
    const rand = mulberry(seed);
    const trunkMats: THREE.Matrix4[] = [];
    const crownMats: THREE.Matrix4[] = [];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    for (let i = 0; i < count; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = radius * (0.25 + Math.sqrt(rand()) * 0.75);
      const h = 26 + rand() * 34;
      const w = 0.8 + rand() * 1.5;
      const x = center[0] + Math.cos(a) * r;
      const z = center[2] + Math.sin(a) * r;
      // keep a clearing open around the camera's vantage point
      if (clear && Math.hypot(x - clear[0], z - clear[2]) < clearR) continue;
      q.setFromEuler(new THREE.Euler(0, rand() * 6.28, (rand() - 0.5) * 0.05));
      // trunk, slightly tapered and leaning
      p.set(x, center[1] + h / 2 - 4, z);
      s.set(w, h, w);
      trunkMats.push(m.compose(p, q, s).clone());
      // three overlapping crowns give a broken, natural silhouette
      for (let k = 0; k < 3; k += 1) {
        const spread = k === 0 ? 0 : 2.6 + rand() * 2.6;
        const ca = rand() * Math.PI * 2;
        p.set(
          x + Math.cos(ca) * spread,
          center[1] + h - 5 + rand() * 5 - k * 1.4,
          z + Math.sin(ca) * spread,
        );
        q.setFromEuler(new THREE.Euler(rand() * 0.5, rand() * 6.28, rand() * 0.5));
        const cw = w * (4.4 + rand() * 3.6) * (k === 0 ? 1.3 : 0.8);
        s.set(cw, cw * 0.42, cw);
        crownMats.push(m.compose(p, q, s).clone());
      }
    }
    return { trunkMats, crownMats };
  }, [center, count, radius, seed, clear, clearR]);

  return (
    <group>
      <instancedMesh
        ref={trunks}
        args={[undefined, undefined, trunkMats.length]}
        material={tallTrunkMat}
        castShadow
        onUpdate={(self) => {
          trunkMats.forEach((mm, i) => self.setMatrixAt(i, mm));
          self.instanceMatrix.needsUpdate = true;
        }}
      >
        <cylinderGeometry args={[0.5, 1.15, 1, 8]} />
      </instancedMesh>
      <instancedMesh
        ref={crowns}
        args={[undefined, undefined, crownMats.length]}
        material={canopyMat}
        castShadow
        onUpdate={(self) => {
          crownMats.forEach((mm, i) => self.setMatrixAt(i, mm));
          self.instanceMatrix.needsUpdate = true;
        }}
      >
        <icosahedronGeometry args={[1, 1]} />
      </instancedMesh>
    </group>
  );
}

/* ── Ground mist — low drifting fog banks on the forest floor ── */
function GroundMist({ center, radius, count = 14, clear, clearR = 0 }: { center: Vec3; radius: number; count?: number; clear?: Vec3; clearR?: number }) {
  const ref = useRef<THREE.Group>(null);
  const banks = useMemo(() => {
    const rand = mulberry(Math.abs(center[0] * 13 + center[2] * 7) + 41);
    const out: { x: number; z: number; scale: number; speed: number; phase: number; bright: boolean }[] = [];
    let guard = 0;
    while (out.length < count && guard < count * 12) {
      guard += 1;
      const x = center[0] + (rand() - 0.5) * radius * 2;
      const z = center[2] + (rand() - 0.5) * radius * 2;
      if (clear && Math.hypot(x - clear[0], z - clear[2]) < clearR) continue;
      out.push({
        x,
        z,
        scale: 16 + rand() * 30,
        speed: 0.3 + rand() * 0.8,
        phase: rand() * 6.28,
        bright: rand() > 0.7,
      });
    }
    return out;
  }, [center, radius, count, clear, clearR]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.children.forEach((child, i) => {
      const b = banks[i];
      if (!b) return;
      child.position.x = b.x + Math.sin(t * 0.06 * b.speed + b.phase) * 8;
      child.position.z = b.z + Math.cos(t * 0.05 * b.speed + b.phase) * 6;
      const s = b.scale * (1 + Math.sin(t * 0.3 + b.phase) * 0.08);
      child.scale.set(s, s * 0.36, 1);
    });
  });

  return (
    <group ref={ref}>
      {banks.map((b, i) => (
        <sprite key={i} position={[b.x, center[1] + 1.6, b.z]}>
          <spriteMaterial
            map={mistTexture(b.bright)}
            color={b.bright ? "#7dffc4" : "#0e3527"}
            transparent
            opacity={b.bright ? 0.16 : 0.62}
            depthWrite={false}
            blending={b.bright ? THREE.AdditiveBlending : THREE.NormalBlending}
          />
        </sprite>
      ))}
    </group>
  );
}

const _mistCache = new Map<boolean, THREE.Texture>();
function mistTexture(bright: boolean): THREE.Texture {
  const cached = _mistCache.get(bright);
  if (cached) return cached;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const rand = mulberry(bright ? 99 : 77);
  for (let i = 0; i < 12; i += 1) {
    const x = 20 + rand() * 88;
    const y = 44 + rand() * 44;
    const r = 20 + rand() * 36;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    if (bright) {
      g.addColorStop(0, "rgba(184,255,224,0.5)");
      g.addColorStop(1, "rgba(125,255,196,0)");
    } else {
      g.addColorStop(0, "rgba(16,52,38,0.75)");
      g.addColorStop(1, "rgba(10,30,22,0)");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  _mistCache.set(bright, tex);
  return tex;
}

/* ── Fireflies — bright motes drifting above the forest floor ── */
function Fireflies({ center, radius, count }: { center: Vec3; radius: number; count: number }) {
  const ref = useRef<THREE.Points>(null);
  const { positions, base, seeds } = useMemo(() => {
    const rand = mulberry(Math.abs(center[0] * 5 + center[2] * 11) + 313);
    const positions = new Float32Array(count * 3);
    const base = new Float32Array(count * 3); // immutable home positions
    const seeds = new Float32Array(count * 4); // phase, rise speed, radius, angle speed
    for (let i = 0; i < count; i += 1) {
      const x = center[0] + (rand() - 0.5) * radius * 2;
      const y = center[1] + 0.5 + rand() * 9;
      const z = center[2] + (rand() - 0.5) * radius * 2;
      positions[i * 3] = base[i * 3] = x;
      positions[i * 3 + 1] = base[i * 3 + 1] = y;
      positions[i * 3 + 2] = base[i * 3 + 2] = z;
      seeds[i * 4] = rand() * 6.28;
      seeds[i * 4 + 1] = 0.2 + rand() * 0.8;
      seeds[i * 4 + 2] = 1.5 + rand() * 4;
      seeds[i * 4 + 3] = 0.2 + rand() * 0.9;
    }
    return { positions, base, seeds };
  }, [center, radius, count]);

  const material = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(234,255,244,1)");
    g.addColorStop(0.3, "rgba(184,255,224,0.8)");
    g.addColorStop(1, "rgba(99,245,180,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    return new THREE.PointsMaterial({
      size: 0.55,
      map: new THREE.CanvasTexture(c),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }, []);

  useFrame(({ clock }) => {
    const pts = ref.current;
    if (!pts) return;
    const attr = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i += 1) {
      const phase = seeds[i * 4];
      const rise = seeds[i * 4 + 1];
      const r = seeds[i * 4 + 2];
      const spin = seeds[i * 4 + 3];
      attr.setX(i, base[i * 3] + Math.sin(t * spin * 0.4 + phase) * r);
      attr.setZ(i, base[i * 3 + 2] + Math.cos(t * spin * 0.3 + phase * 1.7) * r);
      attr.setY(i, base[i * 3 + 1] + Math.sin(t * rise + phase) * 2.2);
    }
    attr.needsUpdate = true;
    // twinkle
    material.opacity = 0.7 + Math.sin(t * 2.6) * 0.25;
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

/* ── Shattered debris realm — broken Temples adrift + energy beam ─ */
function DebrisRealm({ center, spread, seed }: { center: Vec3; spread: number; seed: number }) {
  const group = useRef<THREE.Group>(null);
  const beamMat = useRef<THREE.MeshBasicMaterial>(null);

  const chunks = useMemo(() => {
    const rand = mulberry(seed);
    return Array.from({ length: 22 }, (_, i) => ({
      pos: [
        center[0] + (rand() - 0.5) * spread * 2,
        center[1] + (rand() - 0.5) * spread * 1.1,
        center[2] + (rand() - 0.5) * spread * 2,
      ] as Vec3,
      size: 1.6 + rand() * 6,
      rot: [rand() * 6.28, rand() * 6.28, rand() * 6.28] as Vec3,
      spin: (rand() - 0.5) * 0.24,
      bob: rand() * 6.28,
      kind: i % 3, // 0 slab, 1 column, 2 spire
      glow: rand() > 0.55,
    }));
  }, [center, spread, seed]);

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    group.current.children.forEach((child, i) => {
      const c = chunks[i];
      if (!c) return;
      child.rotation.x = c.rot[0] + t * c.spin * 0.4;
      child.rotation.y = c.rot[1] + t * c.spin;
      child.position.y = c.pos[1] + Math.sin(t * 0.3 + c.bob) * 1.4;
    });
    if (beamMat.current) {
      beamMat.current.opacity = 0.22 + Math.sin(t * 1.7) * 0.08;
    }
  });

  return (
    <group ref={group}>
      {chunks.map((c, i) => (
        <group key={i} position={c.pos} rotation={c.rot}>
          {c.kind === 0 && (
            <mesh material={stoneMat} castShadow receiveShadow>
              <boxGeometry args={[c.size * 2.4, c.size * 0.5, c.size * 1.7]} />
            </mesh>
          )}
          {c.kind === 1 && (
            <mesh material={stoneMat} castShadow receiveShadow>
              <cylinderGeometry args={[c.size * 0.4, c.size * 0.5, c.size * 2.2, 8]} />
            </mesh>
          )}
          {c.kind === 2 && (
            <mesh material={stoneMat} castShadow receiveShadow>
              <coneGeometry args={[c.size * 0.8, c.size * 2.4, 6]} />
            </mesh>
          )}
          {(c.kind === 0 || c.kind === 2) && (
            <mesh material={mossMat} position={[0, c.size * (c.kind === 0 ? 0.3 : 0.62), 0]} scale={[c.size * (c.kind === 0 ? 1.1 : 0.7), 0.16, c.size * 0.9]}>
              <icosahedronGeometry args={[1, 1]} />
            </mesh>
          )}
          {/* faint rune seam, mostly swallowed by moss */}
          {c.glow && (
            <mesh position={[0, c.size * 0.26, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[c.size * 1.6, c.size * 0.3]} />
              <meshBasicMaterial
                color="#63f5b4"
                transparent
                opacity={0.26}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          )}
        </group>
      ))}

      {/* central vertical energy beam */}
      <mesh position={center}>
        <planeGeometry args={[7, spread * 2.4]} />
        <meshBasicMaterial
          ref={beamMat}
          color="#b8ffe0"
          map={shaftTexture2()}
          transparent
          opacity={0.5}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh position={center} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[7, spread * 2.4]} />
        <meshBasicMaterial
          color="#b8ffe0"
          map={shaftTexture2()}
          transparent
          opacity={0.4}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {/* wide ambient glow around the beam */}
      <sprite position={center} scale={[spread * 1.7, spread * 1.7, 1]}>
        <spriteMaterial
          map={mistTexture(true)}
          color="#63f5b4"
          transparent
          opacity={0.18}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}

let _shaft2: THREE.Texture | null = null;
function shaftTexture2(): THREE.Texture {
  if (_shaft2) return _shaft2;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const hg = ctx.createLinearGradient(0, 0, 64, 0);
  hg.addColorStop(0, "rgba(255,255,255,0)");
  hg.addColorStop(0.5, "rgba(255,255,255,1)");
  hg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, 64, 512);
  ctx.globalCompositeOperation = "destination-in";
  const vg = ctx.createLinearGradient(0, 0, 0, 512);
  vg.addColorStop(0, "rgba(255,255,255,0.1)");
  vg.addColorStop(0.3, "rgba(255,255,255,0.85)");
  vg.addColorStop(0.7, "rgba(255,255,255,0.85)");
  vg.addColorStop(1, "rgba(255,255,255,0.1)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 64, 512);
  _shaft2 = new THREE.CanvasTexture(c);
  return _shaft2;
}

/* ── The assembled world ─────────────────────────────────────── */
export function World({ tier, phase }: { tier: QualityTier; phase: string }) {
  const preset = QUALITY_PRESETS[tier];
  const islands = useMemo(() => buildIslands(preset.islands, mulberry(1234)), [preset.islands]);
  const visible = phase !== "loading";

  return (
    <group visible={visible}>
      <DistantStructures />
      <MountainRange />

      {/* Ancient cathedrals emerging from the fog */}
      <CathedralRuin position={[-72, HUB_FLOOR_Y + 0.05, -74]} rotation={0.62} scale={1.15} seed={11} />
      <CathedralRuin position={[84, HUB_FLOOR_Y, -88]} rotation={-0.58} scale={1.0} seed={23} />
      <CathedralRuin position={[0, floorYFor("story"), -196]} rotation={0.04} scale={1.3} seed={31} />
      <CathedralRuin position={[REGIONS.projects.center[0], floorYFor("projects"), 178]} rotation={Math.PI} scale={1.2} seed={47} />
      <CathedralRuin position={[REGIONS.skills.center[0] + 54, floorYFor("skills"), -48]} rotation={-1.15} scale={0.95} seed={59} />
      <CathedralRuin position={[REGIONS.contact.center[0] - 6, floorYFor("contact"), -162]} rotation={0.1} scale={1.15} seed={71} />
      <CathedralRuin position={[-28, floorYFor("archive") - 2, 216]} rotation={Math.PI + 0.2} scale={1.05} seed={83} />

      {/* Broken arcades flanking the paths */}
      <Arcade position={[-46, HUB_FLOOR_Y + 0.05, -32]} rotation={0.5} scale={1.0} seed={7} />
      <Arcade position={[REGIONS.experience.center[0] - 24, floorYFor("experience"), REGIONS.experience.center[2] + 24]} rotation={0.9} scale={1.0} seed={17} />
      <Arcade position={[26, floorYFor("archive"), REGIONS.archive.center[2] - 20]} rotation={2.4} scale={0.9} seed={27} />

      {/* Dark water mirroring the supernatural light */}
      <ReflectivePool center={[26, floorYFor("story") + 0.04, REGIONS.story.center[2] - 20]} radius={14} seed={4} />
      <ReflectivePool center={[REGIONS.contact.center[0] - 26, floorYFor("contact") + 0.04, REGIONS.contact.center[2] - 14]} radius={11} seed={9} />
      <ReflectivePool center={[-30, HUB_FLOOR_Y + 0.04, 14]} radius={9} seed={14} />

      {islands.map((spec, i) => (
        <Island key={i} spec={spec} />
      ))}

      {/* Ruined towers near each destination */}
      <RuinedTower pos={[REGIONS.story.center[0] - 22, REGIONS.story.center[1] - 6, REGIONS.story.center[2] + 8]} height={34} tilt={0.06} seed={11} />
      <RuinedTower pos={[REGIONS.story.center[0] + 26, REGIONS.story.center[1] - 8, REGIONS.story.center[2] - 14]} height={26} tilt={-0.09} seed={23} />
      <RuinedTower pos={[REGIONS.skills.center[0] + 18, REGIONS.skills.center[1] - 6, REGIONS.skills.center[2] + 22]} height={30} tilt={0.04} seed={37} />
      <RuinedTower pos={[REGIONS.contact.center[0] + 20, REGIONS.contact.center[1] - 6, REGIONS.contact.center[2] + 10]} height={38} tilt={-0.05} seed={41} />
      <RuinedTower pos={[REGIONS.archive.center[0] - 24, REGIONS.archive.center[1] - 8, REGIONS.archive.center[2] - 10]} height={44} tilt={0.08} seed={53} />
      <RuinedTower pos={[-8, 2, -66]} height={40} tilt={-0.03} seed={67} />

      {/* Shattered temples floating above the flight paths */}
      <ShatteredTemple pos={[-46, 34, -96]} rot={0.7} seed={101} />
      <ShatteredTemple pos={[58, 40, 44]} rot={-1.1} seed={202} />
      <ShatteredTemple pos={[-104, 44, -34]} rot={2.2} seed={303} />
      <ShatteredTemple pos={[26, 52, 148]} rot={1.4} seed={404} />
      <ShatteredTemple pos={[-14, 30, 60]} rot={-0.4} seed={505} />

      {/* Forest floors — fog-faded mossy ground under every region */}
      <ForestFloor center={[0, HUB_FLOOR_Y, -8]} radius={130} />
      <ForestFloor center={[REGIONS.story.center[0], floorYFor("story"), REGIONS.story.center[2]]} radius={78} />
      <ForestFloor center={[REGIONS.skills.center[0], floorYFor("skills"), REGIONS.skills.center[2]]} radius={78} />
      <ForestFloor center={[REGIONS.projects.center[0], floorYFor("projects"), REGIONS.projects.center[2]]} radius={78} />
      <ForestFloor center={[REGIONS.experience.center[0], floorYFor("experience"), REGIONS.experience.center[2]]} radius={78} />
      <ForestFloor center={[REGIONS.contact.center[0], floorYFor("contact"), REGIONS.contact.center[2]]} radius={78} />
      <ForestFloor center={[REGIONS.archive.center[0], floorYFor("archive"), REGIONS.archive.center[2]]} radius={70} />
      <ForestFloor center={[REGIONS.ending.center[0], floorYFor("ending"), REGIONS.ending.center[2]]} radius={70} />

      {/* Dense tall forests ringing the paths (image 3) */}
      <TallForest center={[0, HUB_FLOOR_Y, -8]} count={tier === "low" ? 34 : 70} radius={110} seed={101} />
      <TallForest center={[0, floorYFor("story"), REGIONS.story.center[2] - 10]} count={tier === "low" ? 24 : 50} radius={72} seed={202} />
      <TallForest center={[REGIONS.skills.center[0] + 10, floorYFor("skills"), REGIONS.skills.center[2] - 8]} count={tier === "low" ? 22 : 46} radius={70} seed={303} />
      <TallForest center={[REGIONS.projects.center[0], floorYFor("projects"), REGIONS.projects.center[2] + 12]} count={tier === "low" ? 22 : 46} radius={70} seed={404} />
      <TallForest center={[REGIONS.experience.center[0] - 8, floorYFor("experience"), REGIONS.experience.center[2] + 8]} count={tier === "low" ? 20 : 42} radius={70} seed={505} clear={REGIONS.experience.camPos} clearR={30} />
      <TallForest center={[REGIONS.contact.center[0], floorYFor("contact"), REGIONS.contact.center[2] - 10]} count={tier === "low" ? 20 : 42} radius={70} seed={606} />

      {/* Ground mist + fireflies hugging the forest floor (image 3) */}
      <GroundMist center={[0, HUB_FLOOR_Y, -8]} radius={100} count={tier === "low" ? 8 : 16} />
      <GroundMist center={[0, floorYFor("story"), REGIONS.story.center[2]]} radius={64} count={tier === "low" ? 6 : 12} />
      <GroundMist center={[REGIONS.projects.center[0], floorYFor("projects"), REGIONS.projects.center[2]]} radius={64} count={tier === "low" ? 6 : 12} />
      <GroundMist center={[REGIONS.contact.center[0], floorYFor("contact"), REGIONS.contact.center[2]]} radius={64} count={tier === "low" ? 6 : 12} />
      <GroundMist center={[REGIONS.experience.center[0], floorYFor("experience"), REGIONS.experience.center[2]]} radius={64} count={tier === "low" ? 6 : 12} clear={REGIONS.experience.camPos} clearR={22} />
      <Fireflies center={[0, HUB_FLOOR_Y, -8]} radius={95} count={tier === "low" ? 40 : 110} />
      <Fireflies center={[0, floorYFor("story"), REGIONS.story.center[2]]} radius={60} count={tier === "low" ? 26 : 70} />
      <Fireflies center={[REGIONS.skills.center[0], floorYFor("skills"), REGIONS.skills.center[2]]} radius={60} count={tier === "low" ? 26 : 70} />
      <Fireflies center={[REGIONS.projects.center[0], floorYFor("projects"), REGIONS.projects.center[2]]} radius={60} count={tier === "low" ? 26 : 70} />
      <Fireflies center={[REGIONS.experience.center[0], floorYFor("experience"), REGIONS.experience.center[2]]} radius={60} count={tier === "low" ? 26 : 70} />
      <Fireflies center={[REGIONS.contact.center[0], floorYFor("contact"), REGIONS.contact.center[2]]} radius={60} count={tier === "low" ? 26 : 70} />

      {/* Shattered debris realm adrift overhead (image 4) */}
      <DebrisRealm center={[-40, 58, -80]} spread={46} seed={707} />
      {tier !== "low" && <DebrisRealm center={[80, 74, 90]} spread={38} seed={808} />}

      {/* Atmospheric layers */}
      <GodRays tier={tier} />
      <CloudLayer tier={tier} />
      <SkyLightning tier={tier} />

      {/* Spectral forests */}
      <SpectralForest center={[REGIONS.story.center[0], REGIONS.story.center[1] - 6, REGIONS.story.center[2] - 26]} count={tier === "low" ? 30 : 66} radius={30} />
      <SpectralForest center={[REGIONS.skills.center[0] - 26, REGIONS.skills.center[1] - 6, REGIONS.skills.center[2] - 18]} count={tier === "low" ? 26 : 56} radius={26} />
      <SpectralForest center={[REGIONS.projects.center[0] + 28, REGIONS.projects.center[1] - 8, REGIONS.projects.center[2] + 22]} count={tier === "low" ? 24 : 50} radius={24} />
      <SpectralForest center={[-46, -2, -46]} count={tier === "low" ? 22 : 44} radius={22} />
      <SpectralForest center={[-135, REGIONS.experience.center[1] - 6, 103]} count={tier === "low" ? 18 : 38} radius={24} />
      <SpectralForest center={[REGIONS.contact.center[0] - 20, REGIONS.contact.center[1] - 6, REGIONS.contact.center[2] + 18]} count={tier === "low" ? 18 : 36} radius={24} />

      {/* Energy rivers threading the realm — skimming the forest floor */}
      <EnergyRiver
        points={[
          [-150, -0.6, 120],
          [-90, -0.9, 70],
          [-30, -0.5, 20],
          [20, -0.8, -30],
          [90, -0.5, -90],
          [150, -0.8, -150],
        ]}
        width={2.6}
      />
      <EnergyRiver
        points={[
          [160, -0.4, 60],
          [100, -0.7, 40],
          [50, -0.4, 70],
          [10, -0.7, 120],
          [-40, -0.4, 165],
        ]}
        width={2}
      />

      <BrokenBridge />

      {/* Worn stone pathways guiding every journey */}
      <StonePath from={[0, HUB_FLOOR_Y, 30]} to={[0, HUB_FLOOR_Y, -6]} width={6.4} seed={91} />
      {HUB_PORTAL_POSITIONS.map((p, i) => (
        <StonePath
          key={i}
          from={[0, HUB_FLOOR_Y, 1]}
          to={[p[0], HUB_FLOOR_Y, p[2] + 2.6]}
          width={3.6}
          bend={i % 2 ? 0.38 : -0.32}
          seed={110 + i}
        />
      ))}
      {(["story", "skills", "projects", "experience", "contact", "archive"] as const).map((r) => {
        const def = REGIONS[r];
        const fy = floorYFor(r);
        return (
          <StonePath
            key={r}
            from={[def.camPos[0], fy, def.camPos[2]]}
            to={[def.center[0], fy, def.center[2] + 2.4]}
            width={3.4}
            bend={0.22}
            seed={240 + Math.abs(def.center[0]) + Math.abs(def.center[2])}
          />
        );
      })}

      {/* Scattered rubble — centuries of collapse */}
      <RubbleField center={[0, HUB_FLOOR_Y, -8]} radius={52} count={tier === "low" ? 26 : 62} seed={5} />
      <RubbleField center={[REGIONS.story.center[0], floorYFor("story"), REGIONS.story.center[2]]} radius={38} count={tier === "low" ? 20 : 46} seed={6} />
      <RubbleField center={[REGIONS.projects.center[0], floorYFor("projects"), REGIONS.projects.center[2]]} radius={38} count={tier === "low" ? 20 : 46} seed={7} />
      <RubbleField center={[REGIONS.experience.center[0], floorYFor("experience"), REGIONS.experience.center[2]]} radius={38} count={tier === "low" ? 20 : 46} seed={8} />
      <RubbleField center={[REGIONS.contact.center[0], floorYFor("contact"), REGIONS.contact.center[2]]} radius={38} count={tier === "low" ? 20 : 46} seed={9} />
      <RubbleField center={[REGIONS.archive.center[0], floorYFor("archive"), REGIONS.archive.center[2]]} radius={34} count={tier === "low" ? 16 : 38} seed={10} />

      <Ghosts count={preset.ghosts} center={[0, 8, -40]} radius={110} />
      <Ghosts count={Math.max(4, Math.floor(preset.ghosts * 0.7))} center={[0, 24, 150]} radius={90} />

      <Debris count={preset.debris} tier={tier} />
      <Dust count={preset.dust} tier={tier} />
    </group>
  );
}
