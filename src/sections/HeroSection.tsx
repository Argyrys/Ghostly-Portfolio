import { Suspense, lazy, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import MagneticButton from "../components/MagneticButton";
import { profile } from "../data";
import { useInView } from "../hooks/useInView";
import { hasWebGL } from "../lib/webgl";
import type { PointerRef } from "../three/SignalCore";

const SignalCore = lazy(() => import("../three/SignalCore"));

type Props = {
  entered: boolean;
  onNavigate: (id: string) => void;
};

export default function HeroSection({ entered, onNavigate }: Props) {
  const reduce = useReducedMotion();
  const [webgl] = useState(() => hasWebGL());
  const pointerRef = useRef<PointerRef["current"]>({ x: 0, y: 0 });
  const { ref: sectionRef, inView } = useInView<HTMLElement>("0px");
  const show3D = webgl && !reduce;

  function handleMove(event: React.PointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
      y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
    };
  }

  function release() {
    pointerRef.current = { x: 0, y: 0 };
  }

  const heroLines = ["Rajat", "Sharma"];

  return (
    <section
      id="home"
      ref={sectionRef}
      className="hero-shell section-shell"
      onPointerMove={handleMove}
      onPointerLeave={release}
    >
      <div className="hero-grid">
        <div>
          <motion.p
            className="eyebrow"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.7, delay: 0.15 }}
          >
            {profile.role} — {profile.location}
          </motion.p>

          <h1 className="hero-title display-font mt-5">
            {heroLines.map((word, index) => (
              <span key={word} className="hero-title__line">
                <motion.span
                  className="hero-title__word"
                  initial={reduce ? false : { y: "112%" }}
                  animate={entered || reduce ? { y: "0%" } : { y: "112%" }}
                  transition={{ duration: 1, delay: 0.2 + index * 0.12, ease: [0.16, 1, 0.3, 1] }}
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            className="mt-6 max-w-xl text-base leading-relaxed text-mist sm:text-lg"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            {profile.tagline} Owns the whole stack end to end — from interface and services to
            intelligence and the platform underneath.
          </motion.p>

          <motion.div
            className="mt-9 flex flex-wrap items-center gap-3"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.8, delay: 0.68 }}
          >
            <MagneticButton>
              <button
                type="button"
                className="signal-button signal-button--primary"
                onClick={() => onNavigate("projects")}
                data-cursor="EXPLORE"
              >
                Explore my work <span aria-hidden="true">→</span>
              </button>
            </MagneticButton>
            <MagneticButton>
              <a
                className="signal-button signal-button--ghost"
                href="#contact"
                onClick={(event) => {
                  event.preventDefault();
                  onNavigate("contact");
                }}
                data-cursor="CONNECT"
              >
                Start a conversation
              </a>
            </MagneticButton>
          </motion.div>

          <motion.dl
            className="mt-12 grid max-w-xl grid-cols-2 gap-4 border-t border-white/10 pt-6 sm:grid-cols-3"
            initial={reduce ? false : { opacity: 0 }}
            animate={entered ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: 0.9, delay: 0.9 }}
          >
            <div>
              <dt className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-mist">
                Public repos
              </dt>
              <dd className="display-font mt-1 text-2xl">11</dd>
            </div>
            <div>
              <dt className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-mist">
                Hackathon team
              </dt>
              <dd className="display-font mt-1 text-2xl">Backend &amp; AI lead</dd>
            </div>
            <div>
              <dt className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-mist">
                Selected systems
              </dt>
              <dd className="display-font mt-1 text-2xl">05</dd>
            </div>
          </motion.dl>

          <motion.button
            type="button"
            className="scroll-cue"
            onClick={() => onNavigate("about")}
            data-cursor="DESCEND"
            aria-label="Scroll to the About section"
            initial={reduce ? false : { opacity: 0 }}
            animate={entered ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: 1, delay: 1.15 }}
          >
            <span className="scroll-cue__track" aria-hidden="true">
              <span className="scroll-cue__dot" />
            </span>
            <span>Scroll to descend</span>
          </motion.button>
        </div>

        <motion.div
          className={`hero-core ${show3D ? "hero-core--3d" : ""}`}
          initial={reduce ? false : { opacity: 0, scale: 0.9 }}
          animate={entered ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
          transition={{ duration: 1.1, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
          aria-hidden="true"
        >
          <div className="hero-core__glow" />

          {show3D ? (
            <Suspense fallback={<div className="hero-core__ring" />}>
              <SignalCore
                active={inView}
                powered={entered}
                pointerRef={pointerRef}
              />
            </Suspense>
          ) : (
            <div className="hero-core__ring" />
          )}

          <div className="hero-core__monogram">RS</div>
          <span className="hero-core__label hero-core__label--one">Web · Android · AI</span>
          <span className="hero-core__label hero-core__label--two">11 public repos</span>
          <span className="hero-core__label hero-core__label--three">Full-stack</span>
        </motion.div>
      </div>
    </section>
  );
}
