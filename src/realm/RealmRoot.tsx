// THE REALM OF DEATHLY CREATIONS — root orchestrator.

import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import CustomCursor from "../components/CustomCursor";
import { hasWebGL } from "../lib/webgl";
import { realmAudio } from "./audio";
import { JourneyProvider, useJourney } from "./store";
import { LoadingScreen, IntroSequence, HUD } from "./Chrome";
import { RegionContent, CrossroadsChoices } from "./RegionContent";
import { WraithSubtitle } from "./Hologram";
import { EndingSequence } from "./Ending";
import { ClassicMode } from "./ClassicMode";
import {
  DIALOGUE,
  detectQuality,
  type RegionId,
} from "./config";

const RealmScene = lazy(() =>
  import("./RealmScene").then((m) => ({ default: m.RealmScene })),
);

/* ── Shell ───────────────────────────────────────────────────── */
export default function RealmRoot() {
  return (
    <JourneyProvider>
      <RealmApp />
    </JourneyProvider>
  );
}

function RealmApp() {
  const {
    state,
    begin,
    travel,
    restart,
    setClassic,
    setPhase,
    wraithCall,
    wraithSay,
    revealArchive,
  } = useJourney();

  const [loadProgress, setLoadProgress] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [volume, setVolume] = useState(0.75);

  const reduced = useMemo(
    () =>
      typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  const webglOK = useMemo(() => hasWebGL(), []);
  const tier = useMemo(() => (webglOK ? detectQuality() : "low"), [webglOK]);
  const returning = useMemo(() => {
    try {
      return localStorage.getItem("realm-entered") === "1";
    } catch {
      return false;
    }
  }, []);

  /* ── Custom loading with meaningful progress ─────────────── */
  useEffect(() => {
    let p = 0;
    let cancelled = false;

    const finish = () => {
      if (cancelled) return;
      setLoadProgress(1);
      setLoaded(true);
      if (state.phase === "loading") begin();
    };

    if (reduced || !webglOK || returning) {
      // Fast path — still show a brief loading card, never an infinite one.
      p = 0.9;
      setLoadProgress(0.9);
      const t = window.setTimeout(finish, 600);
      return () => {
        cancelled = true;
        window.clearTimeout(t);
      };
    }

    const id = window.setInterval(() => {
      p += 0.07 + Math.random() * 0.12;
      if (p >= 1) {
        window.clearInterval(id);
        finish();
      } else {
        setLoadProgress(Math.min(0.95, p));
      }
    }, 130);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Intro routing ────────────────────────────────────────── */
  const handleIntroDone = useCallback(() => {
    try {
      localStorage.setItem("realm-entered", "1");
    } catch {
      /* storage unavailable */
    }
    setPhase("flying");
  }, [setPhase]);

  /** What renders while intro plays; after done, crossroads. */
  const introShown = state.phase === "intro";
  const introComplete = state.phase !== "intro" && state.phase !== "loading";

  /* ── First arrival choreography ───────────────────────────── */
  useEffect(() => {
    if (state.phase !== "flying") return;
    if (state.region !== "hub") return;
    // After intro flight, wraith welcomes + sets first-choice line.
    wraithSay(DIALOGUE.welcome);
    const t1 = window.setTimeout(() => wraithSay(DIALOGUE.firstChoice), 4200);
    return () => window.clearTimeout(t1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase]);

  /* ── "Flying" → "exploring" ──────────────────────────────── */
  useEffect(() => {
    if (state.phase === "flying") {
      // intro hands off with phase=flying after wraith welcome; mark exploring once settled
    }
  }, [state.phase]);

  /* ── Wraith's Call — secret discovery ─────────────────────── */
  useEffect(() => {
    if (state.archiveRevealed) return;
    if (state.region !== "hub") return;
    if (state.phase !== "exploring" && state.phase !== "flying") return;
    const journeyed = state.visited.filter((v) => v !== "hub" && v !== "archive" && v !== "ending");
    if (journeyed.length < 3) return;

    wraithCall(DIALOGUE.archiveCall);
    realmAudio.call();
    const t1 = window.setTimeout(() => {
      revealArchive();
      wraithSay(DIALOGUE.archiveCall, "revelation");
    }, 1900);
    const t3 = window.setTimeout(() => wraithSay(null), 6500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t3);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.visited, state.region, state.phase, state.archiveRevealed]);

  /* ── Threshold auto-opening after exploring enough ────────── */
  // (Visitors can reach it any time via quick access; nothing forced.)

  /* ── Travel helper + dialogue clear ───────────────────────── */
  const go = useCallback(
    (region: RegionId) => {
      if (region === "ending") {
        travel("ending");
      } else {
        travel(region);
      }
      realmAudio.portal();
      realmAudio.ui();
      window.dispatchEvent(new Event("cursor:clear"));
    },
    [travel],
  );

  /* ── Sound ────────────────────────────────────────────────── */
  const toggleSound = useCallback(() => {
    setSoundOn((v) => {
      const next = !v;
      realmAudio.init();
      realmAudio.setEnabled(next);
      if (next) realmAudio.arrive();
      return next;
    });
  }, []);

  const onVolume = useCallback((v: number) => {
    setVolume(v);
    realmAudio.setVolume(v);
  }, []);

  /* ── Classic mode ─────────────────────────────────────────── */
  if (state.classic) {
    return <ClassicMode onExitRealm={() => setClassic(false)} />;
  }

  /* ── Body scroll lock inside the realm ────────────────────── */
  // (Realm is fullscreen overlay; classic restores scrolling.)

  return (
    <div className="realm" data-reduced={reduced ? "true" : "false"}>
      <AnimatePresence>
        {!loaded && <LoadingScreen key="loading" progress={loadProgress} />}
      </AnimatePresence>

      {/* ── 3D realm ── */}
      {loaded && webglOK ? (
        <Suspense fallback={null}>
          <RealmScene tier={tier} />
        </Suspense>
      ) : loaded ? (
        <RealmFallback />
      ) : null}

      {/* ── Content layer ── */}
      {loaded && (
        <>
          {/* Wraith subtitle */}
          <WraithSubtitle line={state.wraith.line} id={state.wraith.key} />

          {/* Intro */}
          <AnimatePresence>
            {introShown && (
              <IntroSequence
                key="intro"
                onDone={handleIntroDone}
                soundOn={soundOn}
                onToggleSound={toggleSound}
              />
            )}
          </AnimatePresence>

          {/* HUD (hidden during intro/loading) */}
          {introComplete && (
            <HUD
              soundOn={soundOn}
              onToggleSound={toggleSound}
              onVolume={onVolume}
              volume={volume}
              onQuickAccess={go}
              onRestart={restart}
              onClassic={() => setClassic(true)}
            />
          )}

          {/* Hub choices / region content / ending */}
          {introComplete && !state.transition.active && (
            <AnimatePresence mode="wait">
              {state.region === "hub" ? (
                <CrossroadsChoices
                  key="hub"
                  onSelect={go}
                  archiveRevealed={state.archiveRevealed}
                  visited={state.visited}
                />
              ) : state.region === "ending" ? (
                <EndingSequence
                  key="ending"
                  onReturn={() => go("hub")}
                  onRestart={restart}
                  onClassic={() => setClassic(true)}
                />
              ) : (
                <RegionContent key={state.region} region={state.region} onClose={() => go("hub")} />
              )}
            </AnimatePresence>
          )}
        </>
      )}

      {/* ── Custom cursor ── */}
      {loaded && introComplete && <CustomCursor />}
    </div>
  );
}

/* ── No-WebGL / graceful fallback ────────────────────────────── */
function RealmFallback() {
  return (
    <div className="realm-fallback">
      <div className="realm-fallback__inner">
        <h1>
          THE REALM OF
          <span>DEATHLY CREATIONS</span>
        </h1>
        <p>
          Your browser can't open the realm in 3D. The full portfolio is still here, in plain
          form.
        </p>
      </div>
    </div>
  );
}
