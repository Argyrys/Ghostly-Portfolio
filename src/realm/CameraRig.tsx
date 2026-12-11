// First-person cinematic camera — eased flight, banking, portal dive, parallax.

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { REGIONS, type RegionId } from "./config";

export type CameraRigProps = {
  /** current region */
  region: RegionId;
  /** target region during a transition */
  target: RegionId | null;
  transitioning: boolean;
  /** 0..1 transition progress (owned by rig, reported up) */
  onProgress?: (p: number) => void;
  /** called when the camera reaches the destination */
  onArrive?: () => void;
  /** pointer -1..1 */
  pointer: { x: number; y: number };
  /** intro flight progress getter (read per-frame) */
  getIntro: () => number;
  reduced: boolean;
  /** allow subtle idle drift while exploring */
  exploring: boolean;
};

const tmpPos = new THREE.Vector3();
const tmpLook = new THREE.Vector3();
const targetPos = new THREE.Vector3();
const targetLook = new THREE.Vector3();

export function CameraRig({
  region,
  target,
  transitioning,
  onProgress,
  onArrive,
  pointer,
  getIntro,
  reduced,
  exploring,
}: CameraRigProps) {
  const { camera } = useThree();
  const progress = useRef(0);
  const lookRef = useRef(new THREE.Vector3(0, 4, -8));
  const initialized = useRef(false);
  const bankRef = useRef(0);
  const introStart = useRef(new THREE.Vector3(0, 16, 190));
  const clockRef = useRef(0);
  const transitionStart = useRef<number | null>(null);
  const arrived = useRef(false);
  const TRANSITION_MS = 2400;

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    clockRef.current += delta;
    const t = clockRef.current;

    const from = REGIONS[region];
    const to = target ? REGIONS[target] : null;
    const intro = getIntro();

    /* ── Intro: glide in from the far dark ─────────────────── */
    if (intro > 0 && intro < 1 && !transitioning) {
      const e = easeInOutCubic(intro);
      tmpPos.lerpVectors(introStart.current, new THREE.Vector3(...from.camPos), e);
      tmpLook.lerpVectors(
        new THREE.Vector3(0, 10, 40),
        new THREE.Vector3(...from.camLook),
        e,
      );
      applyCamera(camera, tmpPos, tmpLook, 0, reduced, pointer, 0.4);
      lookRef.current.copy(tmpLook);
      initialized.current = true;
      return;
    }

    /* ── Transition: fly toward the destination portal ─────── */
    if (transitioning && to) {
      // 3-stage: approach portal → dive through → arrive at region camera
      if (transitionStart.current === null) {
        transitionStart.current = performance.now();
        arrived.current = false;
      }
      const elapsedMs = performance.now() - transitionStart.current;
      const p = Math.min(1, elapsedMs / TRANSITION_MS);
      progress.current = p;
      onProgress?.(p);

      const portalPos = new THREE.Vector3(...from.camLook);
      const hubCam = new THREE.Vector3(...from.camPos);

      if (p < 0.55) {
        // stage 1 — accelerate toward the portal / gate
        const e = easeInCubic(p / 0.55);
        targetPos.lerpVectors(hubCam, portalPos, e);
        targetLook.lerpVectors(
          new THREE.Vector3(...from.camLook),
          new THREE.Vector3(...to.center),
          e,
        );
      } else if (p < 0.78) {
        // stage 2 — warp: streak through the veil
        const e = (p - 0.55) / 0.23;
        const mid = new THREE.Vector3(...to.center).lerp(new THREE.Vector3(...to.camPos), 0.5);
        targetPos.lerpVectors(portalPos, mid, easeInOutCubic(e));
        targetLook.set(...to.center);
      } else {
        // stage 3 — settle into the destination view
        const e = easeOutCubic((p - 0.78) / 0.22);
        const mid = new THREE.Vector3(...to.center).lerp(new THREE.Vector3(...to.camPos), 0.5);
        targetPos.lerpVectors(mid, new THREE.Vector3(...to.camPos), e);
        targetLook.lerpVectors(new THREE.Vector3(...to.center), new THREE.Vector3(...to.camLook), e);
      }

      // banking during the dive
      const dir = targetPos.clone().sub(camera.position);
      const desiredBank = THREE.MathUtils.clamp(-dir.x * 0.01, -0.3, 0.3) * Math.sin(p * Math.PI);
      bankRef.current = THREE.MathUtils.damp(bankRef.current, desiredBank, 5, delta);

      applyCamera(camera, targetPos, targetLook, bankRef.current, reduced, pointer, 1);
      lookRef.current.copy(targetLook);

      if (p >= 1 && !arrived.current) {
        arrived.current = true;
        transitionStart.current = null;
        progress.current = 0;
        bankRef.current = 0;
        onArrive?.();
      }
      return;
    } else {
      transitionStart.current = null;
      arrived.current = false;
    }

    /* ── Exploring: region camera + parallax + idle drift ──── */
    progress.current = 0;
    targetPos.set(...from.camPos);
    targetLook.set(...from.camLook);

    // cinematic idle drift — layered sway, breathing and a slow dolly so the
    // composition keeps evolving (like a camera on a long gimbal move)
    if (!reduced) {
      const sway = Math.sin(t * 0.19);
      const breathe = Math.sin(t * 0.11 + 1.7);
      targetPos.x += sway * 1.5 + Math.sin(t * 0.071 + 0.4) * 0.8;
      targetPos.y += breathe * 0.85;
      // slow push-in / pull-back that lingers at the extremes
      const dolly = Math.sin(t * 0.043);
      targetPos.z += Math.sin(t * 0.083) * 0.9 + Math.sign(dolly) * dolly * dolly * 2.4;
      targetLook.x += Math.sin(t * 0.13 + 0.6) * 1.35;
      targetLook.y += Math.sin(t * 0.097) * 0.55;
      targetLook.z += Math.sin(t * 0.05) * 1.0;
    }

    const dampFactor = initialized.current ? 2.6 : 12;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.x, dampFactor, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.y, dampFactor, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.z, dampFactor, delta);

    lookRef.current.x = THREE.MathUtils.damp(lookRef.current.x, targetLook.x, dampFactor, delta);
    lookRef.current.y = THREE.MathUtils.damp(lookRef.current.y, targetLook.y, dampFactor, delta);
    lookRef.current.z = THREE.MathUtils.damp(lookRef.current.z, targetLook.z, dampFactor, delta);

    // a whisper of roll keeps the horizon alive without feeling shaky
    const desiredBank = reduced ? 0 : Math.sin(t * 0.12) * 0.014 + Math.sin(t * 0.27 + 1) * 0.005;
    bankRef.current = THREE.MathUtils.damp(bankRef.current, desiredBank, 1.4, delta);
    applyCamera(
      camera,
      camera.position,
      lookRef.current,
      bankRef.current,
      reduced,
      pointer,
      exploring ? 1 : 0.6,
    );
    initialized.current = true;
  });

  return null;
}

function applyCamera(
  camera: THREE.Camera,
  pos: THREE.Vector3,
  look: THREE.Vector3,
  bank: number,
  reduced: boolean,
  pointer: { x: number; y: number },
  parallaxAmount: number,
) {
  const px = reduced ? 0 : pointer.x * 1.6 * parallaxAmount;
  const py = reduced ? 0 : pointer.y * 1.0 * parallaxAmount;

  tmpPos.copy(pos);
  tmpPos.x += px;
  tmpPos.y += py;
  camera.position.copy(tmpPos);

  tmpLook.copy(look);
  tmpLook.x += pointer.x * 3.4 * parallaxAmount;
  tmpLook.y -= pointer.y * 2.0 * parallaxAmount;
  camera.lookAt(tmpLook);

  if (!reduced && bank !== 0) {
    camera.rotateZ(bank);
  }
}

function easeInOutCubic(x: number) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
function easeInCubic(x: number) {
  return x * x * x;
}
function easeOutCubic(x: number) {
  return 1 - Math.pow(1 - x, 3);
}
