import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export type PointerRef = { current: { x: number; y: number } };

type SceneProps = {
  pointerRef: PointerRef;
  powered: boolean;
};

function shellPositions(count: number, minRadius: number, maxRadius: number) {
  const array = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const radius = minRadius + Math.random() * (maxRadius - minRadius);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    array[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    array[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
    array[i * 3 + 2] = radius * Math.cos(phi);
  }
  return array;
}

function CoreScene({ pointerRef, powered }: SceneProps) {
  const tiltRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const shellRef = useRef<THREE.Points>(null);
  const dustRef = useRef<THREE.Points>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const ringC = useRef<THREE.Mesh>(null);
  const lightA = useRef<THREE.PointLight>(null);
  const lightB = useRef<THREE.PointLight>(null);
  const scaleRef = useRef(0.55);

  const nearShell = useMemo(() => shellPositions(420, 2.1, 3.4), []);
  const farShell = useMemo(() => shellPositions(260, 3.8, 5.6), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const { x, y } = pointerRef.current;

    // Power-on scale
    const targetScale = powered ? 1 : 0.55;
    scaleRef.current += (targetScale - scaleRef.current) * Math.min(1, dt * 3.2);
    if (tiltRef.current) tiltRef.current.scale.setScalar(scaleRef.current);

    // Pointer-responsive tilt (eased)
    if (tiltRef.current) {
      tiltRef.current.rotation.y += (x * 0.55 - tiltRef.current.rotation.y) * Math.min(1, dt * 3);
      tiltRef.current.rotation.x += (-y * 0.35 - tiltRef.current.rotation.x) * Math.min(1, dt * 3);
    }

    // Idle spin
    if (spinRef.current) spinRef.current.rotation.y += dt * 0.16;
    if (coreRef.current) {
      coreRef.current.rotation.x += dt * 0.07;
      coreRef.current.rotation.z -= dt * 0.045;
    }

    // Orbital rings
    if (ringA.current) ringA.current.rotation.z += dt * 0.32;
    if (ringB.current) ringB.current.rotation.z -= dt * 0.21;
    if (ringC.current) ringC.current.rotation.z += dt * 0.14;

    // Particle shells
    if (shellRef.current) shellRef.current.rotation.y += dt * 0.03;
    if (dustRef.current) {
      dustRef.current.rotation.y -= dt * 0.018;
      dustRef.current.rotation.x = Math.sin(t * 0.12) * 0.06;
    }

    // Orbiting lights
    if (lightA.current) {
      lightA.current.position.set(Math.cos(t * 0.5) * 3.4, Math.sin(t * 0.36) * 1.7, Math.sin(t * 0.5) * 3.4);
      lightA.current.intensity = 26 + Math.sin(t * 1.4) * 6;
    }
    if (lightB.current) {
      lightB.current.position.set(Math.cos(t * 0.34 + Math.PI) * 4.2, Math.cos(t * 0.5) * -2, Math.sin(t * 0.34 + Math.PI) * 4.2);
      lightB.current.intensity = 20 + Math.cos(t * 1.1) * 5;
    }

    // Subtle camera parallax
    state.camera.position.x += (x * 0.45 - state.camera.position.x) * Math.min(1, dt * 2.4);
    state.camera.position.y += (-y * 0.3 - state.camera.position.y) * Math.min(1, dt * 2.4);
    state.camera.lookAt(0, 0, 0);
  });

  return (
    <group ref={tiltRef} scale={0.55}>
      <group ref={spinRef}>
        {/* Faceted core */}
        <mesh ref={coreRef}>
          <icosahedronGeometry args={[1.12, 1]} />
          <meshStandardMaterial
            color="#0A1020"
            emissive="#65E0FF"
            emissiveIntensity={0.55}
            flatShading
            metalness={0.92}
            roughness={0.22}
          />
        </mesh>

        {/* Wireframe shell */}
        <mesh scale={1.34}>
          <icosahedronGeometry args={[1.12, 0]} />
          <meshBasicMaterial
            color="#65E0FF"
            wireframe
            transparent
            opacity={0.32}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Inner glow */}
        <mesh scale={1.75}>
          <sphereGeometry args={[1.12, 24, 24]} />
          <meshBasicMaterial
            color="#65E0FF"
            transparent
            opacity={0.06}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Orbital rings */}
      <mesh ref={ringA} rotation={[Math.PI / 2.2, 0.3, 0]}>
        <torusGeometry args={[2.1, 0.012, 6, 160]} />
        <meshBasicMaterial color="#65E0FF" transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} />
        <mesh position={[2.1, 0, 0]}>
          <sphereGeometry args={[0.05, 12, 12]} />
          <meshBasicMaterial color="#BCEEFF" />
        </mesh>
      </mesh>

      <mesh ref={ringB} rotation={[Math.PI / 1.7, -0.5, 0.4]}>
        <torusGeometry args={[2.7, 0.01, 6, 160]} />
        <meshBasicMaterial color="#8D7CFF" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
        <mesh position={[-2.7, 0, 0]}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshBasicMaterial color="#C3B9FF" />
        </mesh>
      </mesh>

      <mesh ref={ringC} rotation={[Math.PI / 2.6, 0.9, -0.3]}>
        <torusGeometry args={[3.3, 0.008, 6, 160]} />
        <meshBasicMaterial color="#F6C66B" transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* Particle shells */}
      <points ref={shellRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[nearShell, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.038}
          color="#9adcff"
          transparent
          opacity={0.9}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <points ref={dustRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[farShell, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.026}
          color="#8D7CFF"
          transparent
          opacity={0.55}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Lighting */}
      <ambientLight intensity={0.35} />
      <pointLight ref={lightA} color="#65E0FF" intensity={26} distance={16} />
      <pointLight ref={lightB} color="#8D7CFF" intensity={20} distance={18} />
      <directionalLight position={[2, 4, 5]} intensity={0.6} color="#EAF0FF" />
    </group>
  );
}

export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

type SignalCoreProps = {
  active: boolean;
  powered: boolean;
  pointerRef: PointerRef;
};

export default function SignalCore({ active, powered, pointerRef }: SignalCoreProps) {
  return (
    <Canvas
      className="signal-core-canvas"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 6.4], fov: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={active ? "always" : "never"}
    >
      <CoreScene pointerRef={pointerRef} powered={powered} />
    </Canvas>
  );
}
