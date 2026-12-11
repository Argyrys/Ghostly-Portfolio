// THE SIGNAL WRAITH — procedural spectral entity.
// Hooded silhouette, emerald core, smoke cloak, particle emission, 9 animation states.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { WraithState } from "./store";

/* ── Cloak shader — flowing, edge-distorted spectral smoke ───── */
const cloakVertex = /* glsl */ `
  uniform float uTime;
  uniform float uDissolve;
  uniform float uFlow;
  varying vec2 vUv;
  varying float vEdge;
  varying vec3 vNormalW;

  // cheap 3d-ish noise
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vUv = uv;
    vec3 pos = position;

    // billowing — stronger toward the hem
    float hem = smoothstep(0.75, 0.0, uv.y);
    float n = noise(vec3(pos.x * 1.6, pos.y * 1.1 - uTime * 0.6, pos.z * 1.6));
    float n2 = noise(vec3(pos.x * 3.4 + 5.0, pos.y * 2.2 - uTime * 1.1, pos.z * 3.4));
    float billow = (n * 0.7 + n2 * 0.3);

    // radial expansion + wavy hem
    vec3 radial = normalize(vec3(pos.x, 0.0, pos.z) + 0.0001);
    pos += radial * billow * (0.16 + hem * 0.55) * uFlow;
    pos.y += sin(pos.y * 2.4 + uTime * 1.4) * hem * 0.14 * uFlow;
    pos.x += sin(uTime * 0.9 + pos.y) * hem * 0.1 * uFlow;

    // dissolve — erode from the bottom up + noise threshold
    float d = noise(vec3(pos.x * 4.0, pos.y * 3.0, pos.z * 4.0));
    float cut = uDissolve * 1.4;
    if (pos.y < -1.0 && (d + (pos.y + 1.0) * 0.4) < cut) {
      pos += radial * 3.0 * uDissolve; // burst outward while dissolving
    }

    vEdge = hem;
    vNormalW = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const cloakFragment = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uDissolve;
  uniform vec3 uColor;
  uniform vec3 uCore;
  varying vec2 vUv;
  varying float vEdge;
  varying vec3 vNormalW;

  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }

  void main() {
    // internal energy pattern — slow flowing veins
    float veins = sin(vUv.y * 30.0 - uTime * 2.0 + sin(vUv.x * 12.0) * 2.0) * 0.5 + 0.5;
    veins = pow(veins, 3.0);

    // fresnel-ish rim from normal
    float rim = pow(1.0 - abs(vNormalW.z), 2.0);

    vec3 col = mix(uColor, uCore, veins * 0.6 + rim * 0.5);

    // hood is darker, hem glows
    float bodyAlpha = mix(0.5, 0.9, vUv.y);
    float alpha = bodyAlpha * uOpacity;
    alpha += veins * 0.25 + rim * 0.3;
    alpha *= (1.0 - uDissolve * 0.85);

    // speckle dissolve holes
    float d = hash(vec3(floor(vUv * 90.0), floor(uTime * 2.0)));
    if (uDissolve > 0.02 && d < uDissolve * 0.7) alpha *= 0.15;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

/* ── Particle emission from the body ─────────────────────────── */
function WraithParticles({ active }: { active: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const COUNT = 260;

  const { positions, seeds } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const seeds = new Float32Array(COUNT * 4); // x phase, y offset, speed, radius
    for (let i = 0; i < COUNT; i += 1) {
      seeds[i * 4] = Math.random() * Math.PI * 2;
      seeds[i * 4 + 1] = Math.random();
      seeds[i * 4 + 2] = 0.25 + Math.random() * 0.8;
      seeds[i * 4 + 3] = 0.3 + Math.random() * 1.1;
    }
    return { positions, seeds };
  }, []);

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
      size: 0.24,
      map: new THREE.CanvasTexture(c),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }, []);

  useFrame(({ clock }) => {
    const pts = ref.current;
    if (!pts) return;
    const attr = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    const rate = active ? 1 : 0.5;
    for (let i = 0; i < COUNT; i += 1) {
      const phase = seeds[i * 4];
      const life = (seeds[i * 4 + 1] + t * seeds[i * 4 + 2] * 0.22 * rate) % 1;
      const radius = seeds[i * 4 + 3] * (0.5 + life * 0.9);
      const angle = phase + t * 0.4 + life * 2.2;
      const y = -3.1 + life * 7.0;
      attr.setXYZ(i, Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    }
    attr.needsUpdate = true;
    material.opacity = active ? 0.9 : 0.55;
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

/* ── The arm used for portal-activation / calling gestures ───── */
function WraithArm({
  side,
  raise,
  forward,
}: {
  side: -1 | 1;
  raise: number;
  forward: number;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const idle = Math.sin(clock.elapsedTime * 1.1 + (side > 0 ? 0 : Math.PI)) * 0.06;
    ref.current.rotation.x = -forward * 1.5 + idle;
    // arms held outstretched to the sides, lifting further when gesturing
    ref.current.rotation.z = side * (1.06 + raise * 0.46);
  });
  return (
    <group ref={ref} position={[side * 0.72, 0.5, 0]}>
      {/* upper + fore limb as a tapered chain */}
      <mesh position={[0, -0.5, 0]} rotation={[0, 0, 0]}>
        <capsuleGeometry args={[0.14, 0.8, 4, 8]} />
        <primitive object={armMat} attach="material" />
      </mesh>
      <group position={[0, -1.0, 0]}>
        <mesh position={[0, -0.42, 0]}>
          <capsuleGeometry args={[0.11, 0.7, 4, 8]} />
          <primitive object={armMat} attach="material" />
        </mesh>
        {/* hand glow */}
        <mesh position={[0, -0.9, 0]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshBasicMaterial color="#eafff4" transparent opacity={0.9} />
        </mesh>
        <pointLight color="#63f5b4" intensity={raise * 6} distance={6} position={[0, -0.9, 0]} />
      </group>
    </group>
  );
}

const armMat = new THREE.MeshStandardMaterial({
  color: "#0a2a1e",
  emissive: "#1a9a66",
  emissiveIntensity: 0.55,
  transparent: true,
  opacity: 0.82,
  roughness: 0.5,
});

/* ── Hanging vine tendrils — sleeves + hem (image 1) ─────────── */
const vineMat = new THREE.MeshStandardMaterial({
  color: "#0d3a26",
  emissive: "#1fae72",
  emissiveIntensity: 0.5,
  roughness: 0.75,
  transparent: true,
  opacity: 0.9,
});

function VineTendrils() {
  const group = useMemo(() => {
    const rand = (() => {
      let a = 7331;
      return () => {
        a = (a * 16807) % 2147483647;
        return a / 2147483647;
      };
    })();
    const g = new THREE.Group();
    // strands hang from the shoulders/sleeves down past the hem
    const strands: { x: number; z: number; len: number; sway: number }[] = [];
    for (let i = 0; i < 14; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = 0.7 + rand() * 0.75;
      strands.push({
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        len: 1.6 + rand() * 2.4,
        sway: (rand() - 0.5) * 0.9,
      });
    }
    strands.forEach((s) => {
      const pts: THREE.Vector3[] = [];
      const segs = 7;
      for (let j = 0; j <= segs; j += 1) {
        const t = j / segs;
        pts.push(
          new THREE.Vector3(
            s.x + Math.sin(t * 4 + s.sway * 6) * 0.16 * t,
            0.3 - t * s.len,
            s.z + Math.cos(t * 3.4 + s.sway * 5) * 0.14 * t,
          ),
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 12, 0.035, 4, false),
        vineMat,
      );
      g.add(tube);
      // leaf nubs along the strand
      for (let k = 1; k < segs; k += 2) {
        const p = curve.getPoint(k / segs);
        const leaf = new THREE.Mesh(leafGeo, vineMat);
        leaf.position.copy(p);
        leaf.scale.setScalar(0.5 + rand() * 0.7);
        leaf.rotation.set(rand() * 3, rand() * 3, rand() * 3);
        g.add(leaf);
      }
    });
    return g;
  }, []);

  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.rotation.z = Math.sin(t * 0.7) * 0.04;
    ref.current.rotation.x = Math.sin(t * 0.55 + 1) * 0.03;
  });

  return <primitive ref={ref} object={group} position={[0, 0.4, 0]} />;
}

const leafGeo = (() => {
  const g = new THREE.SphereGeometry(0.14, 6, 5);
  g.scale(1, 0.35, 1.7);
  return g;
})();

/* ── Green flame ribbons swirling above the hood ─────────────── */
const ribbonVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform float uBoost;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    float h = uv.y;
    vec3 pos = position;
    // aurora bloom: a narrow column at the hood that spreads wide, wispy at the tip
    float bloom = smoothstep(0.0, 0.34, h);
    float wisp  = 1.0 - 0.62 * smoothstep(0.6, 1.0, h);
    float taper = mix(0.14, 1.0, bloom) * wisp;
    pos.x *= taper;
    // swirl the ribbon around its vertical axis as it rises
    float ang = uPhase + h * 3.2 + uTime * 1.1;
    float ca = cos(ang);
    float sa = sin(ang);
    float x = pos.x;
    pos.x = x * ca;
    pos.z = x * sa;
    // big slow lateral curl — the aurora S-shape, strongest at the top
    float curl = sin(h * 2.3 - uTime * 0.85 + uPhase) * h * h * 2.4;
    float sway = sin(h * 5.0 - uTime * 2.4 + uPhase) * (0.06 + h * 0.9) * uBoost;
    pos.x += curl * (0.8 + uBoost * 0.4) + sway;
    pos.z += (curl * 0.4 + sway * 0.35) * uBoost;
    // tip flicker
    pos.y += sin(h * 8.0 - uTime * 3.6 + uPhase) * 0.22 * h * uBoost;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const ribbonFragment = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform float uBoost;
  varying vec2 vUv;
  void main() {
    float h = vUv.y;
    float edge = abs(vUv.x - 0.5) * 2.0;
    float body = smoothstep(1.0, 0.1, edge);
    // solid through the body, fading only at the very tip
    float tip = pow(1.0 - h, 0.5);
    // white-hot column rising straight out of the hood
    float core = smoothstep(0.34, 0.0, h) * smoothstep(0.7, 0.1, edge);
    float flick = 0.65 + 0.35 * sin(vUv.x * 24.0 + uTime * 4.5 + uPhase * 3.0 + h * 12.0);
    vec3 col = mix(
      vec3(0.55, 1.0, 0.78),
      vec3(0.14, 0.92, 0.55),
      clamp(h * 1.25 + edge * 0.35, 0.0, 1.0)
    );
    col = mix(col, vec3(0.95, 1.0, 0.98), core);
    float a = body * tip * flick * (0.62 + uBoost * 0.3);
    gl_FragColor = vec4(col * (1.2 + core * 1.6 + tip * 0.7), a);
  }
`;

function FlameRibbon({
  width,
  height,
  phase,
  active,
  gesture,
}: {
  width: number;
  height: number;
  phase: number;
  active: boolean;
  gesture: number;
}) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: phase },
          uBoost: { value: 1 },
        },
        vertexShader: ribbonVertex,
        fragmentShader: ribbonFragment,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [phase],
  );

  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.elapsedTime;
    mat.uniforms.uBoost.value = active ? 1 + gesture * 0.9 : 1;
  });

  return (
    <mesh position={[0, 2.05 + height / 2, 0]} material={mat}>
      <planeGeometry args={[width, height, 1, 36]} />
    </mesh>
  );
}

/* ── Green flame / energy plume rising above the hood ────────── */
function HeadPlume({ active, gesture }: { active: boolean; gesture: number }) {
  const ref = useRef<THREE.Points>(null);
  const glow = useRef<THREE.Sprite>(null);
  const COUNT = 190;

  const { positions, seeds } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const seeds = new Float32Array(COUNT * 4); // phase, life offset, speed, radius
    for (let i = 0; i < COUNT; i += 1) {
      seeds[i * 4] = Math.random() * Math.PI * 2;
      seeds[i * 4 + 1] = Math.random();
      seeds[i * 4 + 2] = 0.35 + Math.random() * 0.9;
      seeds[i * 4 + 3] = 0.25 + Math.random() * 1.0;
    }
    return { positions, seeds };
  }, []);

  const material = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(234,255,244,1)");
    g.addColorStop(0.4, "rgba(125,255,196,0.6)");
    g.addColorStop(1, "rgba(47,229,143,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    return new THREE.PointsMaterial({
      size: 0.34,
      map: new THREE.CanvasTexture(c),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }, []);

  useFrame(({ clock }) => {
    const pts = ref.current;
    if (!pts) return;
    const attr = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    const boost = active ? 1.5 + gesture * 1.5 : 1;
    const height = 6.6 + (active ? gesture * 2.2 : 0);
    for (let i = 0; i < COUNT; i += 1) {
      const phase = seeds[i * 4];
      const life = (seeds[i * 4 + 1] + t * seeds[i * 4 + 2] * 0.5 * boost) % 1;
      // narrow column at the hood that blooms outward as it rises
      const spread = Math.pow(life, 0.65) * (1 - life * 0.3);
      const r = seeds[i * 4 + 3] * spread * 2.6 * (0.9 + Math.sin(t * 2 + phase) * 0.15);
      const angle = phase + t * 1.1 + life * 3.2;
      const y = 2.05 + life * height;
      attr.setXYZ(i, Math.cos(angle) * r, y, Math.sin(angle) * r);
    }
    attr.needsUpdate = true;
    material.opacity = active ? 0.95 : 0.8;

    if (glow.current) {
      const s = 7.2 + Math.sin(t * 2.1) * 0.5 + (active ? gesture * 1.8 : 0);
      glow.current.scale.set(3.4 + (active ? gesture * 0.5 : 0), s, 1);
    }
  });

  return (
    <group>
      {/* swirling flame ribbons — the wide aurora plume (image 1) */}
      <FlameRibbon width={4.6} height={6.4} phase={0} active={active} gesture={gesture} />
      <FlameRibbon width={3.4} height={5.2} phase={2.09} active={active} gesture={gesture} />
      <FlameRibbon width={5.4} height={7.2} phase={4.19} active={active} gesture={gesture} />
      <FlameRibbon width={2.6} height={4.4} phase={1.05} active={active} gesture={gesture} />
      <FlameRibbon width={6.0} height={7.8} phase={5.24} active={active} gesture={gesture} />
      <FlameRibbon width={4.0} height={5.8} phase={3.14} active={active} gesture={gesture} />

      {/* ember sparks rising through the plume */}
      <points ref={ref} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <primitive object={material} attach="material" />
      </points>

      {/* white-hot core glow right above the hood */}
      <sprite position={[0, 2.35, 0.05]} scale={[2.2, 2.4, 1]}>
        <spriteMaterial
          map={auraTexture()}
          color="#eafff4"
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* vertical glow behind the plume */}
      <sprite ref={glow} position={[0, 5.2, -0.15]} scale={[3.4, 7.2, 1]}>
        <spriteMaterial
          map={auraTexture()}
          color="#7dffc4"
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}

/* ── Main wraith component ───────────────────────────────────── */
export type SignalWraithProps = {
  state: WraithState;
  /** world position */
  position: [number, number, number];
  /** target look-at point */
  lookAt?: [number, number, number];
  scale?: number;
  /**0..1 progress of current gesture (driven externally for calls) */
  gesture?: number;
  onArrive?: () => void;
};

export function SignalWraith({
  state,
  position,
  lookAt,
  scale = 1,
  gesture = 0,
}: SignalWraithProps) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const cloakMat = useRef<THREE.ShaderMaterial>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const auraRef = useRef<THREE.Sprite>(null);
  const trailRef = useRef<THREE.Group>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDissolve: { value: 0 },
      uFlow: { value: 1 },
      uOpacity: { value: 1 },
      uColor: { value: new THREE.Color("#0d4a33") },
      uCore: { value: new THREE.Color("#7dffc4") },
    }),
    [],
  );

  const visible = state !== "hidden";
  const targetDissolve = state === "dissolving" ? 1 : 0;
  const targetOpacity =
    state === "materializing" ? 0.35 : state === "hidden" ? 0 : 1;

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (cloakMat.current) {
      const u = cloakMat.current.uniforms;
      u.uTime.value = t;
      u.uDissolve.value = THREE.MathUtils.damp(u.uDissolve.value, targetDissolve, 3, delta);
      u.uOpacity.value = THREE.MathUtils.damp(u.uOpacity.value, targetOpacity, 4, delta);
      u.uFlow.value = state === "flight" || state === "guiding" ? 1.7 : 1;
    }
    if (!root.current) return;

    // hover float
    root.current.position.x = position[0];
    root.current.position.z = position[2];
    const bob = Math.sin(t * 0.9) * 0.28;
    const targetY = position[1] + bob + (state === "flight" || state === "guiding" ? Math.sin(t * 2.2) * 0.2 : 0);
    root.current.position.y = THREE.MathUtils.damp(root.current.position.y, targetY, 5, delta);

    // materialize scale-in
    const targetScale =
      state === "hidden" ? 0.001 : state === "materializing" ? scale * 0.92 : scale;
    const s = THREE.MathUtils.damp(root.current.scale.x, targetScale, 4, delta);
    root.current.scale.setScalar(s);

    // face the camera (or lookAt) with a gentle supernatural drift
    const target = lookAt ?? [0, 4, 26];
    const dx = target[0] - root.current.position.x;
    const dz = target[2] - root.current.position.z;
    const desiredYaw = Math.atan2(dx, dz) + Math.sin(t * 0.5) * 0.1;
    root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, desiredYaw, 3.2, delta);
    root.current.rotation.z = THREE.MathUtils.damp(
      root.current.rotation.z,
      Math.sin(t * 0.7) * 0.05 + (state === "flight" ? 0.18 : 0),
      3,
      delta,
    );

    // core pulse + gem glint
    if (coreRef.current) {
      const pulse = 1 + Math.sin(t * 2.4) * 0.14 + (state === "calling" ? gesture * 0.7 : 0);
      coreRef.current.scale.setScalar(pulse);
      coreRef.current.rotation.y = t * 0.7;
      const m = coreRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.75 + Math.sin(t * 2.4) * 0.2;
    }
    if (auraRef.current) {
      const a = 4.6 + Math.sin(t * 1.6) * 0.4 + (state === "calling" ? gesture * 3 : 0);
      auraRef.current.scale.set(a, a, 1);
      const m = auraRef.current.material as THREE.SpriteMaterial;
      m.opacity = (state === "dissolving" ? 0.25 : 0.5) + (state === "calling" ? gesture * 0.4 : 0);
    }
    if (body.current) {
      body.current.position.y = Math.sin(t * 1.3) * 0.1;
    }
  });

  // gesture mapping
  const raise =
    state === "calling" ? Math.min(1, gesture * 2) : state === "portal" ? 1 : 0;
  const forward = state === "calling" ? Math.min(1, gesture * 1.6) : state === "guiding" ? 0.35 : 0.1;

  if (!visible && state === "hidden") {
    // still render (so transitions animate) but the state machine hides it via opacity
  }

  return (
    <group ref={root} position={position} scale={0.001}>
      <group ref={body}>
        {/* cloak — lathe silhouette (hood + shoulders + flowing robe) */}
        <mesh>
          <LatheGeometry />
          <shaderMaterial
            ref={cloakMat}
            vertexShader={cloakVertex}
            fragmentShader={cloakFragment}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* hood — darker shell with void interior */}
        <Hood />

        {/* green flame plume rising from the head */}
        <HeadPlume
          active={state === "calling" || state === "flight" || state === "guiding"}
          gesture={gesture}
        />

        {/* chest gem — faceted emerald set proud of the robe */}
        <mesh ref={coreRef} position={[0, 0.58, 0.66]} rotation={[0.5, 0, 0]}>
          <octahedronGeometry args={[0.34, 0]} />
          <meshBasicMaterial color="#eafff4" transparent opacity={0.95} />
        </mesh>
        <mesh position={[0, 0.58, 0.64]} rotation={[0.5, 0, 0]}>
          <octahedronGeometry args={[0.56, 0]} />
          <meshBasicMaterial
            color="#2fe58f"
            transparent
            opacity={0.32}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <sprite position={[0, 0.58, 0.58]} scale={[1.7, 1.7, 1]}>
          <spriteMaterial
            map={auraTexture()}
            color="#7dffc4"
            transparent
            opacity={0.55}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <pointLight color="#37e08c" intensity={10} distance={16} decay={2} position={[0, 0.58, 0.9]} />

        {/* soft aura */}
        <sprite ref={auraRef} position={[0, 0.3, 0]}>
          <spriteMaterial
            map={auraTexture()}
            color="#63f5b4"
            transparent
            opacity={0.5}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>

        {/* arms */}
        <WraithArm side={-1} raise={raise} forward={forward * 0.7} />
        <WraithArm side={1} raise={raise} forward={forward} />

        {/* hanging vine tendrils from sleeves and hem */}
        <VineTendrils />

        {/* trailing energy stream behind */}
        <group ref={trailRef}>
          <TrailStream />
        </group>

        <WraithParticles active={state === "flight" || state === "guiding" || state === "calling"} />
      </group>

      {/* Wraith's Call — expanding energy wave */}
      {state === "calling" && <CallWave gesture={gesture} />}
    </group>
  );
}

/* ── Cloak lathe profile ─────────────────────────────────────── */
function LatheGeometry() {
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    // profile from hem (y=-3.3, long flowing robe) up to hood top (y=2.1)
    const profile: [number, number][] = [
      [0.05, -3.3],
      [1.8, -3.16],
      [1.56, -2.5],
      [1.3, -1.8],
      [1.06, -1.05],
      [0.86, -0.2],
      [0.86, 0.4],
      [0.78, 0.9],
      [0.6, 1.3],
      [0.44, 1.65],
      [0.3, 1.95],
      [0.12, 2.12],
      [0.02, 2.16],
    ];
    profile.forEach(([x, y]) => pts.push(new THREE.Vector2(x, y)));
    const g = new THREE.LatheGeometry(pts, 40);
    return g;
  }, []);
  return <primitive object={geo} attach="geometry" />;
}

/* ── Hood — darker overhanging shell with a void face ────────── */
function Hood() {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.72, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.62);
    g.scale(1, 1.15, 1.1);
    return g;
  }, []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#051a12",
        emissive: "#0e6b46",
        emissiveIntensity: 0.35,
        roughness: 0.7,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      }),
    [],
  );
  return (
    <group>
      <mesh geometry={geo} material={mat} position={[0, 1.4, 0.06]} rotation={[0.34, 0, 0]} />
      {/* the void where a face should be */}
      <mesh position={[0, 1.36, 0.42]} rotation={[0.3, 0, 0]}>
        <sphereGeometry args={[0.4, 16, 16]} />
        <meshBasicMaterial color="#010604" />
      </mesh>
      {/* backlight halo behind the hood — the plume's glow silhouettes the head */}
      <sprite position={[0, 1.7, -0.55]} scale={[3.4, 3.8, 1]}>
        <spriteMaterial
          map={auraTexture()}
          color="#b8ffe0"
          transparent
          opacity={0.65}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}

/* ── Aura sprite texture ─────────────────────────────────────── */
let _aura: THREE.Texture | null = null;
function auraTexture(): THREE.Texture {
  if (_aura) return _aura;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(234,255,244,0.9)");
  g.addColorStop(0.28, "rgba(99,245,180,0.42)");
  g.addColorStop(0.6, "rgba(47,229,143,0.14)");
  g.addColorStop(1, "rgba(47,229,143,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _aura = new THREE.CanvasTexture(c);
  return _aura;
}

/* ── Trailing stream (guiding / flight) ──────────────────────── */
function TrailStream() {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i += 1) {
      const t = i / 24;
      pts.push(new THREE.Vector3(Math.sin(t * 6) * 0.2 * t, -0.4 - t * 3.4, t * 1.6));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 32, 0.16, 6, false);
  }, []);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#63f5b4",
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useFrame(({ clock }) => {
    if (!ref.current) return;
    mat.opacity = 0.28 + Math.sin(clock.elapsedTime * 3) * 0.14;
  });
  return <mesh ref={ref} geometry={geo} material={mat} position={[0, 0.4, -0.2]} rotation={[0.5, 0, 0]} />;
}

/* ── Wraith's Call energy wave ───────────────────────────────── */
function CallWave({ gesture }: { gesture: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!ref.current) return;
    const s = 1 + gesture * 26;
    ref.current.scale.setScalar(s);
    const m = ref.current.material as THREE.MeshBasicMaterial;
    m.opacity = Math.max(0, 0.75 * (1 - gesture));
  });
  return (
    <mesh ref={ref} position={[0, 0.6, 1.2]} rotation={[0, 0, 0]}>
      <ringGeometry args={[0.9, 1.05, 48]} />
      <meshBasicMaterial
        color="#b8ffe0"
        transparent
        opacity={0.7}
        side={THREE.DoubleSide}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}
