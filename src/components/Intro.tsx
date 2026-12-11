import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import ScrambleText from "./ScrambleText";

type Props = {
  entered: boolean;
  onEnter: () => void;
};

const INTRO_DURATION = 1500;

export default function Intro({ entered, onEnter }: Props) {
  const reduce = useReducedMotion();
  const [progress, setProgress] = useState(reduce ? 1 : 0);

  useEffect(() => {
    if (entered || reduce) return undefined;

    let frame = 0;
    let start: number | null = null;
    let finishTimer = 0;

    function tick(now: number) {
      if (start === null) start = now;
      const value = Math.min(1, (now - start) / INTRO_DURATION);
      setProgress(value);
      if (value < 1) {
        frame = window.requestAnimationFrame(tick);
      } else {
        finishTimer = window.setTimeout(onEnter, 420);
      }
    }

    frame = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(finishTimer);
    };
  }, [entered, reduce, onEnter]);

  const line = (text: string, index: number) =>
    reduce ? (
      <span key={text} className="intro-name__line">
        <span className="intro-name__word">{text}</span>
      </span>
    ) : (
      <span key={text} className="intro-name__line">
        <motion.span
          className="intro-name__word"
          initial={{ y: "112%", rotate: 3 }}
          animate={{ y: "0%", rotate: 0 }}
          transition={{ duration: 1.05, delay: 0.12 + index * 0.14, ease: [0.16, 1, 0.3, 1] }}
        >
          {text}
        </motion.span>
      </span>
    );

  return (
    <motion.div
      className="intro-shell"
      exit={{ opacity: 0, scale: 1.08, filter: "blur(14px)" }}
      transition={{ duration: 0.75, ease: [0.65, 0, 0.35, 1] }}
    >
      <div className="intro-grid" aria-hidden="true" />
      <div className="intro-orbit" aria-hidden="true" />
      <div className="intro-vignette" aria-hidden="true" />

      <div className="relative z-10 flex flex-col items-center gap-7 px-6 text-center">
        <motion.p
          className="eyebrow"
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.05 }}
        >
          <ScrambleText text="THE REALM OF DEATHLY CREATIONS" />
        </motion.p>

        <h1 className="intro-name display-font">
          {line("Rajat", 0)}
          {line("Sharma", 1)}
        </h1>

        <motion.p
          className="max-w-md text-sm leading-relaxed text-mist sm:text-base"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.55 }}
        >
          Full-stack developer building production apps across web, Android, and AI.
        </motion.p>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.85 }}
        >
          <button type="button" className="signal-button signal-button--primary" onClick={onEnter}>
            Enter my world <span aria-hidden="true">→</span>
          </button>
        </motion.div>
      </div>

      <div className="intro-progress" aria-hidden="true">
        <div className="intro-progress__track">
          <div
            className="intro-progress__bar"
            style={{ transform: `scaleX(${progress.toFixed(3)})` }}
          />
        </div>
        <p className="mt-3 text-center text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-mist">
          {progress < 1 ? "Calibrating the field" : "Signal locked"}
        </p>
      </div>
    </motion.div>
  );
}
