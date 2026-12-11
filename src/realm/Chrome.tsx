// Loading sequence, intro cinematic, HUD (map / quick access / sound / restart).

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { REGIONS, INTRO_DURATION, type RegionId } from "./config";
import { useJourney } from "./store";
import { setIntroProgress } from "./intro-state";

const ease = [0.16, 1, 0.3, 1] as const;

/* ── Loading screen ──────────────────────────────────────────── */
export function LoadingScreen({ progress }: { progress: number }) {
  return (
    <motion.div
      className="loading"
      exit={{ opacity: 0, filter: "blur(12px)" }}
      transition={{ duration: 0.9, ease }}
      role="status"
      aria-live="polite"
      aria-label="Loading the realm"
    >
      <div className="loading__symbol" aria-hidden="true">
        <svg viewBox="0 0 120 120" className="loading__rune">
          <circle cx="60" cy="60" r="52" className="loading__ring loading__ring--a" />
          <circle cx="60" cy="60" r="38" className="loading__ring loading__ring--b" />
          <circle cx="60" cy="60" r="24" className="loading__ring loading__ring--c" />
          <path d="M60 18 L60 102 M18 60 L102 60" className="loading__cross" />
          <circle cx="60" cy="60" r="7" className="loading__core" />
        </svg>
      </div>

      <h1 className="loading__title">
        THE REALM OF<br />
        <span>DEATHLY CREATIONS</span>
      </h1>

      <div className="loading__bar" aria-hidden="true">
        <span style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
      <p className="loading__pct">{Math.round(progress * 100)}%</p>
      <p className="loading__status">
        {progress < 0.3
          ? "Summoning the fog…"
          : progress < 0.6
            ? "Raising the ruined towers…"
            : progress < 0.85
              ? "Lighting the portals…"
              : "The Wraith is coming…"}
      </p>
    </motion.div>
  );
}

/* ── Intro cinematic ─────────────────────────────────────────── */
export function IntroSequence({
  onDone,
  soundOn,
  onToggleSound,
}: {
  onDone: () => void;
  soundOn?: boolean;
  onToggleSound?: () => void;
}) {
  const { wraithSay, setPhase } = useJourney();
  const [stage, setStage] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Drive the camera flight + staged title choreography.
  useEffect(() => {
    if (reduced) {
      setIntroProgress(1);
      onDone();
      return;
    }

    let raf = 0;
    const start = performance.now();
    const tick = () => {
      const elapsed = (performance.now() - start) / 1000;
      const p = Math.min(1, elapsed / INTRO_DURATION);
      setIntroProgress(p);

      if (elapsed > 3.2 && elapsed < 3.6) setStage(1); // title
      if (elapsed > 6.4 && elapsed < 6.8) setStage(2); // subtitle
      if (elapsed > 8.6 && elapsed < 9.0) setStage(3); // wraith line

      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setIntroProgress(1);
        onDone();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onDone, reduced]);

  // Wraith dialogue beats.
  useEffect(() => {
    if (stage === 3) wraithSay("Welcome, traveller. You've entered The Realm of Deathly Creations.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const skip = () => {
    if (skipped) return;
    setSkipped(true);
    setIntroProgress(1);
    wraithSay(null);
    onDone();
  };

  const startExplore = () => {
    setIntroProgress(1);
    setPhase("flying");
    onDone();
  };

  return (
    <div className="intro" role="region" aria-label="Introduction">
      {/* darkness lifting */}
      <div className="intro__veil" aria-hidden="true" />

      <AnimatePresence>
        {stage >= 1 && (
          <motion.div
            key="title"
            className="intro__title-wrap"
            initial={{ opacity: 0, y: 40, filter: "blur(18px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 1.6, ease }}
          >
            <p className="intro__pre">Enter the unknown</p>
            <h1 className="intro__title">
              THE REALM OF
              <span>DEATHLY CREATIONS</span>
            </h1>
          </motion.div>
        )}

        {stage >= 2 && (
          <motion.p
            key="sub"
            className="intro__sub"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, ease }}
          >
            An exploration of imagination, technology, and the worlds I've created.
          </motion.p>
        )}
      </AnimatePresence>

      <div className="intro__controls">
        <button className="intro__btn intro__btn--primary" onClick={startExplore} data-cursor="ENTER">
          Start Exploration
        </button>
        <button className="intro__btn" onClick={skip} data-cursor="SKIP">
          Skip Intro
        </button>
        {onToggleSound && (
          <button
            className="intro__btn"
            onClick={onToggleSound}
            aria-pressed={soundOn}
            data-cursor={soundOn ? "MUTE" : "SOUND"}
          >
            {soundOn ? "Sound On" : "Sound Off"}
          </button>
        )}
      </div>
    </div>
  );
}

/* ── HUD ─────────────────────────────────────────────────────── */
export function HUD({
  soundOn,
  onToggleSound,
  onVolume,
  volume,
  onQuickAccess,
  onRestart,
  onClassic,
}: {
  soundOn: boolean;
  onToggleSound: () => void;
  onVolume: (v: number) => void;
  volume: number;
  onQuickAccess: (r: RegionId) => void;
  onRestart: () => void;
  onClassic: () => void;
}) {
  const { state, back, canGoBack } = useJourney();
  const [mapOpen, setMapOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const quick: RegionId[] = ["story", "skills", "projects", "experience", "contact"];

  return (
    <div className="hud">
      {/* brand */}
      <div className="hud__brand">
        <span className="hud__emblem" aria-hidden="true">
          ◈
        </span>
        <span className="hud__name">
          THE REALM OF <strong>DEATHLY CREATIONS</strong>
        </span>
      </div>

      {/* journey map toggle */}
      <div className="hud__cluster hud__cluster--map">
        <button
          className="hud__btn"
          onClick={() => setMapOpen((v) => !v)}
          aria-expanded={mapOpen}
          aria-controls="journey-map"
          data-cursor="MAP"
        >
          <span aria-hidden="true">⌖</span> Journey Map
        </button>
        {canGoBack && (
          <button className="hud__btn" onClick={back} data-cursor="BACK">
            <span aria-hidden="true">←</span> Back
          </button>
        )}
      </div>

      {/* settings cluster */}
      <div className="hud__cluster hud__cluster--right">
        <button
          className="hud__btn"
          onClick={() => setSettingsOpen((v) => !v)}
          aria-expanded={settingsOpen}
          data-cursor="SETTINGS"
        >
          <span aria-hidden="true">⚙</span>
        </button>

        <button
          className={`hud__btn hud__btn--sound${soundOn ? " is-on" : ""}`}
          onClick={onToggleSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? "Mute sound" : "Enable sound"}
          data-cursor={soundOn ? "MUTE" : "SOUND"}
        >
          <span aria-hidden="true">{soundOn ? "🔊" : "🔇"}</span>
        </button>
      </div>

      {/* journey map */}
      <AnimatePresence>
        {mapOpen && (
          <motion.div
            id="journey-map"
            className="map"
            initial={{ opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.35, ease }}
            role="navigation"
            aria-label="Journey map"
          >
            <div className="map__head">
              <span>JOURNEY MAP</span>
              <span className="map__progress">
                {state.visited.length}/{Object.keys(REGIONS).length - 1} regions
              </span>
            </div>
            <div className="map__rail" aria-hidden="true">
              <span
                style={{
                  width: `${(state.visited.length / (Object.keys(REGIONS).length - 1)) * 100}%`,
                }}
              />
            </div>
            <ul className="map__list">
              {quick.map((r) => (
                <li key={r}>
                  <button
                    className={`map__item${state.region === r ? " is-current" : ""}${
                      state.visited.includes(r) ? " is-seen" : ""
                    }`}
                    onClick={() => {
                      onQuickAccess(r);
                      setMapOpen(false);
                    }}
                    data-cursor="TRAVEL"
                  >
                    <span className="map__dot" aria-hidden="true" />
                    {REGIONS[r].label}
                    {state.region === r && <span className="map__you">you are here</span>}
                  </button>
                </li>
              ))}
              {state.archiveRevealed && (
                <li>
                  <button
                    className={`map__item${state.region === "archive" ? " is-current" : ""}${
                      state.visited.includes("archive") ? " is-seen" : ""
                    }`}
                    onClick={() => {
                      onQuickAccess("archive");
                      setMapOpen(false);
                    }}
                    data-cursor="TRAVEL"
                  >
                    <span className="map__dot map__dot--secret" aria-hidden="true" />
                    The Hidden Archive
                  </button>
                </li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {/* settings */}
      <AnimatePresence>
        {settingsOpen && (
          <motion.div
            className="settings"
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease }}
            role="group"
            aria-label="Experience settings"
          >
            <label className="settings__row">
              <span>Volume</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(volume * 100)}
                onChange={(e) => onVolume(Number(e.target.value) / 100)}
                aria-label="Volume"
              />
            </label>
            <button className="settings__action" onClick={onRestart} data-cursor="RESTART">
              ↺ Restart journey
            </button>
            <button className="settings__action" onClick={onClassic} data-cursor="CLASSIC">
              ▤ Classic Mode
            </button>
            <a className="settings__action" href={REGIONS.ending.id === "ending" ? "#ending" : "#"} onClick={(e) => { e.preventDefault(); onQuickAccess("ending"); }}>
              ✦ Reach the Threshold
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      {/* quick access dock */}
      <nav className="quickdock" aria-label="Quick access">
        {quick.map((r) => (
          <button
            key={r}
            className={`quickdock__btn${state.region === r ? " is-active" : ""}`}
            onClick={() => onQuickAccess(r)}
            aria-current={state.region === r ? "true" : undefined}
            data-cursor="TRAVEL"
            title={REGIONS[r].label}
          >
            <QuickIcon id={r} />
            <span className="quickdock__label">{REGIONS[r].label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

function QuickIcon({ id }: { id: RegionId }) {
  const path: Record<string, string> = {
    story: "M12 3v18M5 8l7-5 7 5M5 8v8l7 5 7-5V8",
    skills: "M12 3l7 4v10l-7 4-7-4V7z M12 8v8M8 10v4M16 10v4",
    projects: "M4 7h16v12H4z M4 7l8-4 8 4M9 19v-6h6v6",
    experience: "M4 18l5-6 4 3 6-9M4 21h16",
    contact: "M3 6h18v12H3z M3 6l9 7 9-7",
  };
  return (
    <svg viewBox="0 0 24 24" className="quickdock__icon" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d={path[id]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
