// The Realm canvas — world, portals, wraith, fog, lighting, camera.

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";
import { World } from "./World";
import { HubPortals, RegionGate } from "./Portals";
import { SignalWraith } from "./SignalWraith";
import { CameraRig } from "./CameraRig";
import { environmentTexture, radialGlowTexture } from "./materials";
import {
  REGIONS,
  QUALITY_PRESETS,
  type QualityTier,
  type RegionId,
} from "./config";
import { useJourney } from "./store";
import { introProgress } from "./intro-state";

/* ── Fog controller — lerps color + density per region ──────── */
function FogController({ region, target }: { region: RegionId; target: RegionId | null }) {
  const { scene } = useThree();
  const colorRef = useRef(new THREE.Color(REGIONS[region].fog));
  const densityRef = useRef(REGIONS[region].fogDensity);

  useEffect(() => {
    if (!scene.fog) {
      scene.fog = new THREE.FogExp2(REGIONS[region].fog, REGIONS[region].fogDensity);
    }
  }, [scene]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const dest = target ?? region;
    const def = REGIONS[dest];
    const goalColor = new THREE.Color(def.fog);
    colorRef.current.lerp(goalColor, 1 - Math.exp(-delta * 1.6));
    densityRef.current = THREE.MathUtils.damp(densityRef.current, def.fogDensity * 0.8, 1.8, delta);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(colorRef.current);
      scene.fog.density = densityRef.current;
    }
    scene.background = colorRef.current;
  });

  return null;
}

/* ── Image-based lighting — a dark emerald night sky ─────────── */
function RealmEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const tex = environmentTexture();
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const env = pmrem.fromEquirectangular(tex).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    pmrem.dispose();
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene]);
  return null;
}

/* ── Subtle cinematic grade — gentle bloom on HDR highlights ─── */
function CinematicPost({ tier }: { tier: QualityTier }) {
  const enabled = tier !== "low";
  const { gl, scene, camera, size } = useThree();
  const composer = useMemo(() => {
    if (!enabled) return null;
    // No MSAA on the post target: ANGLE/D3D11 (seen on Intel UHD) resolves a
    // multisampled half-float target incorrectly, leaving a huge black region.
    // FXAA at the end of the chain keeps edges smooth on every driver.
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const c = new EffectComposer(gl, target);
    c.addPass(new RenderPass(scene, camera));
    // low strength / high threshold: only hot portal light and pale highlights bloom
    c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 0.32, 0.7, 1.1));
    c.addPass(new OutputPass());
    c.addPass(new ShaderPass(FXAAShader));
    return c;
  }, [enabled, tier, gl, scene, camera]);

  useEffect(() => {
    if (!composer) return;
    composer.setPixelRatio(gl.getPixelRatio());
    composer.setSize(size.width, size.height);
    const fxaa = composer.passes[composer.passes.length - 1] as ShaderPass;
    const pr = gl.getPixelRatio();
    fxaa.material.uniforms.resolution.value.set(1 / (size.width * pr), 1 / (size.height * pr));
  }, [composer, size, gl]);

  useEffect(() => () => composer?.dispose(), [composer]);

  useFrame(() => {
    if (composer) composer.render();
    else gl.render(scene, camera);
  }, 1);

  return null;
}

/* ── Lighting ────────────────────────────────────────────────── */
function RealmLights({ transition, tier }: { transition: boolean; tier: QualityTier }) {
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const shadows = tier !== "low";

  useFrame(({ clock }) => {
    if (keyRef.current) {
      keyRef.current.intensity = 1.5 + Math.sin(clock.elapsedTime * 0.18) * 0.08;
    }
  });

  return (
    <>
      <ambientLight intensity={0.13} color="#0c2e21" />
      <hemisphereLight args={["#1d5c42", "#010604", 0.28]} />
      <directionalLight
        ref={keyRef}
        position={[-58, 108, 46]}
        intensity={1.5}
        color={transition ? "#e4fff2" : "#d6f2e4"}
        castShadow={shadows}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-155}
        shadow-camera-right={155}
        shadow-camera-top={155}
        shadow-camera-bottom={-155}
        shadow-camera-near={10}
        shadow-camera-far={380}
        shadow-bias={-0.0005}
        shadow-normalBias={0.035}
      />
      {/* cold emerald rim from the opposite horizon */}
      <directionalLight position={[70, 34, -90]} intensity={0.34} color="#3fe59a" />
      <pointLight position={[0, 19, -2]} intensity={70} distance={80} decay={2} color="#1de08a" />
      <pointLight position={[0, 62, 152]} intensity={40} distance={110} decay={2} color="#63f5b4" />
    </>
  );
}

/* ── Region gate inside each destination ─────────────────────── */
function DestinationGate({ region, onSelect }: { region: RegionId; onSelect: (r: RegionId) => void }) {
  if (region === "hub" || region === "ending") return null;
  return <RegionGate region={region} onSelect={onSelect} />;
}

/* ── Region beacon — a tall light column marking the destination ── */
function RegionBeacon({ region, active }: { region: RegionId; active: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const def = REGIONS[region];
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const m = ref.current.material as THREE.MeshBasicMaterial;
    m.opacity = (active ? 0.12 : 0.055) + Math.sin(clock.elapsedTime * 1.4 + region.length) * 0.03;
    ref.current.scale.y = 1 + Math.sin(clock.elapsedTime * 0.8) * 0.06;
  });
  return (
    <mesh ref={ref} position={[def.center[0], def.center[1] + 42, def.center[2]]}>
      <cylinderGeometry args={[0.5, 2.4, 84, 8, 1, true]} />
      <meshBasicMaterial
        color={def.hue}
        transparent
        opacity={0.2}
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

/* ── Region soul-light — a restrained emerald source so each ──── */
/* destination reads out of the fog instead of sinking into black. */
function RegionGlow({ region }: { region: RegionId }) {
  const def = REGIONS[region];
  if (region === "hub" || region === "ending") return null;
  const [cx, cy, cz] = def.center;
  const dx = cx - def.camPos[0];
  const dz = cz - def.camPos[2];
  const len = Math.hypot(dx, dz) || 1;
  // A supernatural lamp placed a few metres in front of the subject: close
  // enough that inverse-square falloff actually reaches the geometry.
  const lx = cx - (dx / len) * 8;
  const lz = cz - (dz / len) * 8;
  return (
    <group>
      <pointLight position={[lx, cy + 2.5, lz]} intensity={560} distance={72} decay={2} color={def.hue} />
      <pointLight position={[cx, cy + 14, cz]} intensity={300} distance={95} decay={2} color={def.hue} />
      {/* soul-light pooled on the ground keeps the destination readable in fog */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, cy - 3.32, cz]}>
        <planeGeometry args={[28, 28]} />
        <meshBasicMaterial
          map={radialGlowTexture()}
          color={def.hue}
          transparent
          opacity={0.06}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {/* faint vertical bloom hugging the beacon base */}
      <sprite position={[cx, cy + 5, cz]} scale={[10, 16, 1]}>
        <spriteMaterial
          map={radialGlowTexture()}
          color={def.hue}
          transparent
          opacity={0.045}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}

/* ── Wraith positioning per state ────────────────────────────── */
function WraithDirector({ region, phase }: { region: RegionId; phase: string }) {
  const { state } = useJourney();
  const w = state.wraith;
  const [pos, setPos] = useState<[number, number, number]>([0, 6, 6]);
  const gestureRef = useRef(0);
  const [, force] = useState(0);

  const def = REGIONS[region];

  // Choose a home position: ahead-left of the camera in the current region.
  useEffect(() => {
    if (w.state === "hidden") return;
    const home: [number, number, number] =
      region === "hub"
        ? [-6.5, 6.2, 2]
        : [def.center[0] - 7, def.center[1] + 4.5, def.center[2] + 7];
    setPos(home);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.key, region]);

  // Drive gesture progress for "calling"
  useFrame((_, delta) => {
    if (w.state === "calling") {
      gestureRef.current = Math.min(1, gestureRef.current + delta / 1.6);
      force((n) => n + 1);
    } else if (gestureRef.current !== 0) {
      gestureRef.current = 0;
    }
  });

  if (phase === "loading") return null;

  return (
    <SignalWraith
      state={w.state}
      position={pos}
      lookAt={[def.camPos[0], def.camPos[1], def.camPos[2]]}
      scale={region === "hub" ? 1.15 : 1}
      gesture={gestureRef.current}
    />
  );
}

/* ── The scene ───────────────────────────────────────────────── */
export function RealmScene({ tier, onFps }: { tier: QualityTier; onFps?: (fps: number) => void }) {
  const { state, arrive, travel } = useJourney();
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const reduced = useMemo(
    () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  const preset = QUALITY_PRESETS[tier];

  const handleSelect = (region: RegionId) => {
    if (region === state.region && !state.transition.active) return;
    travel(region);
  };

  // FPS meter (adaptive quality hook)
  useEffect(() => {
    if (!onFps) return;
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const tick = () => {
      frames += 1;
      const now = performance.now();
      if (now - last >= 1000) {
        onFps(Math.round((frames * 1000) / (now - last)));
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onFps]);

  return (
    <Canvas
      dpr={preset.dpr}
      shadows={tier !== "low"}
      gl={{
        antialias: preset.antialias,
        powerPreference: "high-performance",
        alpha: false,
        stencil: false,
      }}
      camera={{ fov: 62, near: 0.1, far: 900, position: [0, 16, 190] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
      }}
      onPointerMove={(e) => {
        setPointer({
          x: (e.clientX / window.innerWidth) * 2 - 1,
          y: (e.clientY / window.innerHeight) * 2 - 1,
        });
      }}
      style={{ position: "absolute", inset: 0, display: "block" }}
    >
      <RealmEnvironment />
      <FogController region={state.region} target={state.transition.target} />
      <RealmLights transition={state.transition.active} tier={tier} />

      <CameraRig
        region={state.region}
        target={state.transition.target}
        transitioning={state.transition.active}
        onArrive={arrive}
        pointer={pointer}
        getIntro={() => introProgress.value}
        reduced={reduced}
        exploring={state.phase === "exploring"}
      />

      <Suspense fallback={null}>
        <World tier={tier} phase={state.phase} />
      </Suspense>

      <HubPortals
        onSelect={handleSelect}
        onHover={() => undefined}
        archiveRevealed={state.archiveRevealed}
      />
      <DestinationGate region={state.region} onSelect={handleSelect} />
      <RegionGlow region={state.region} />

      {(["story", "skills", "projects", "experience", "contact", "archive", "ending"] as RegionId[]).map(
        (r) => (
          <RegionBeacon key={r} region={r} active={state.region === r} />
        ),
      )}

      <WraithDirector region={state.region} phase={state.phase} />

      {/* pointer light follows the gaze */}
      <pointLight
        position={[pointer.x * 20, 8 - pointer.y * 8, state.region ? REGIONS[state.region].camPos[2] - 14 : 0]}
        intensity={5}
        distance={32}
        decay={2}
        color="#b8ffe0"
      />

      <CinematicPost tier={tier} />
    </Canvas>
  );
}
