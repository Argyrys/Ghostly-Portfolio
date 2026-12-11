// Journey engine — phase machine, region history, branching state.

import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { REGIONS, type Focus, type Phase, type RegionId } from "./config";

export type WraithState =
  | "hidden"
  | "materializing"
  | "idle"
  | "interaction"
  | "calling"
  | "guiding"
  | "portal"
  | "revelation"
  | "flight"
  | "dissolving";

export type WraithPose = {
  state: WraithState;
  line: string | null;
  /** increments every time the wraith is repositioned / re-posed */
  key: number;
};

export type Transition = {
  active: boolean;
  target: RegionId | null;
  /** 0 → 1 progress, driven by the scene */
  intensity: number;
};

export type JourneyState = {
  phase: Phase;
  region: RegionId;
  history: RegionId[];
  visited: RegionId[];
  focus: Focus;
  wraith: WraithPose;
  transition: Transition;
  /** regions whose hidden archive portal has been revealed */
  archiveRevealed: boolean;
  endingSeen: boolean;
  classic: boolean;
};

export type JourneyApi = {
  state: JourneyState;
  /** Begin the intro cinematic. */
  begin: () => void;
  /** Fly to a region (pushes history). */
  travel: (target: RegionId, opts?: { silent?: boolean }) => void;
  /** Return to the previous region. */
  back: () => void;
  /** Restart the whole journey. */
  restart: () => void;
  /** Land after a transition completes (scene calls this). */
  arrive: () => void;
  setFocus: (focus: Focus) => void;
  wraithSay: (line: string | null, state?: WraithState) => void;
  wraithCall: (line: string) => void;
  revealArchive: () => void;
  reachEnding: () => void;
  setClassic: (on: boolean) => void;
  setPhase: (phase: Phase) => void;
  canGoBack: boolean;
};

const initialState: JourneyState = {
  phase: "loading",
  region: "hub",
  history: [],
  visited: ["hub"],
  focus: null,
  wraith: { state: "hidden", line: null, key: 0 },
  transition: { active: false, target: null, intensity: 0 },
  archiveRevealed: false,
  endingSeen: false,
  classic: false,
};

const JourneyContext = createContext<JourneyApi | null>(null);

export function JourneyProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<JourneyState>(initialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  const begin = useCallback(() => {
    setState((s) => ({ ...s, phase: "intro" }));
  }, []);

  const travel = useCallback((target: RegionId, opts?: { silent?: boolean }) => {
    setState((s) => {
      if (s.transition.active || s.region === target) return s;
      const current = s.region;
      const history =
        target === "hub"
          ? []
          : [...s.history, current].slice(-8);
      return {
        ...s,
        history,
        visited: s.visited.includes(target) ? s.visited : [...s.visited, target],
        transition: { active: true, target, intensity: 0 },
        focus: null,
        wraith: opts?.silent
          ? s.wraith
          : {
              state: "guiding",
              line: REGIONS[target].wraithLine ?? null,
              key: s.wraith.key + 1,
            },
      };
    });
  }, []);

  const back = useCallback(() => {
    setState((s) => {
      if (s.transition.active || s.history.length === 0) return s;
      const prev = s.history[s.history.length - 1];
      return {
        ...s,
        history: s.history.slice(0, -1),
        transition: { active: true, target: prev, intensity: 0 },
        focus: null,
        wraith: { state: "guiding", line: null, key: s.wraith.key + 1 },
      };
    });
  }, []);

  const arrive = useCallback(() => {
    setState((s) => {
      if (!s.transition.target) return s;
      const target = s.transition.target;
      return {
        ...s,
        region: target,
        phase: target === "ending" ? "ending" : s.phase === "intro" ? "exploring" : s.phase,
        transition: { active: false, target: null, intensity: 0 },
        endingSeen: target === "ending" ? true : s.endingSeen,
        wraith:
          target === "hub"
            ? { state: "idle", line: null, key: s.wraith.key + 1 }
            : { ...s.wraith, state: "idle" },
      };
    });
  }, []);

  const restart = useCallback(() => {
    setState({
      ...initialState,
      phase: "flying",
      classic: stateRef.current.classic,
      wraith: { state: "hidden", line: null, key: 0 },
    });
  }, []);

  const setFocus = useCallback((focus: Focus) => {
    setState((s) => ({ ...s, focus }));
  }, []);

  const wraithSay = useCallback((line: string | null, w: WraithState = "idle") => {
    setState((s) => ({
      ...s,
      wraith: { state: w, line, key: s.wraith.key + 1 },
    }));
  }, []);

  const wraithCall = useCallback((line: string) => {
    setState((s) => ({
      ...s,
      wraith: { state: "calling", line, key: s.wraith.key + 1 },
    }));
  }, []);

  const revealArchive = useCallback(() => {
    setState((s) => (s.archiveRevealed ? s : { ...s, archiveRevealed: true }));
  }, []);

  const reachEnding = useCallback(() => {
    setState((s) => ({ ...s, endingSeen: true, phase: "ending" }));
  }, []);

  const setClassic = useCallback((on: boolean) => {
    setState((s) => ({ ...s, classic: on }));
  }, []);

  const setPhase = useCallback((phase: Phase) => {
    setState((s) => ({ ...s, phase }));
  }, []);

  const api = useMemo<JourneyApi>(
    () => ({
      state,
      begin,
      travel,
      back,
      restart,
      arrive,
      setFocus,
      wraithSay,
      wraithCall,
      revealArchive,
      reachEnding,
      setClassic,
      setPhase,
      canGoBack: state.history.length > 0 && !state.transition.active,
    }),
    [
      state,
      begin,
      travel,
      back,
      restart,
      arrive,
      setFocus,
      wraithSay,
      wraithCall,
      revealArchive,
      reachEnding,
      setClassic,
      setPhase,
    ],
  );

  return <JourneyContext.Provider value={api}>{children}</JourneyContext.Provider>;
}

export function useJourney(): JourneyApi {
  const ctx = useContext(JourneyContext);
  if (!ctx) throw new Error("useJourney must be used inside <JourneyProvider>");
  return ctx;
}
