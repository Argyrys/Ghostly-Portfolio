// The Threshold — cinematic ending sequence.

import { motion } from "framer-motion";
import { profile } from "../data";
import { useJourney } from "./store";
import { HoloAction } from "./Hologram";

const ease = [0.16, 1, 0.3, 1] as const;

export function EndingSequence({
  onReturn,
  onRestart,
  onClassic,
}: {
  onReturn: () => void;
  onRestart: () => void;
  onClassic: () => void;
}) {
  const { state } = useJourney();

  return (
    <motion.div
      className="ending"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.2, ease }}
      role="region"
      aria-label="The Threshold — ending"
    >
      <div className="ending__portal" aria-hidden="true">
        <span className="ending__ring ending__ring--1" />
        <span className="ending__ring ending__ring--2" />
        <span className="ending__ring ending__ring--3" />
        <span className="ending__core" />
      </div>

      <motion.div
        className="ending__content"
        initial={{ opacity: 0, y: 40, filter: "blur(14px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ delay: 0.5, duration: 1.3, ease }}
      >
        <p className="ending__pre">The Wraith speaks one last time</p>
        <h2 className="ending__title">
          Every creation begins somewhere.
          <span>Perhaps yours begins here.</span>
        </h2>

        <div className="ending__identity">
          <span className="ending__mark" aria-hidden="true">
            ◈
          </span>
          <div>
            <strong>{profile.name}</strong>
            <span>{profile.role} · {profile.location}</span>
          </div>
        </div>

        <div className="ending__actions">
          <HoloAction href={`mailto:${profile.email}`} primary>
            {profile.email}
          </HoloAction>
          <HoloAction href={profile.linkedin}>LinkedIn</HoloAction>
          <HoloAction href={profile.github}>GitHub</HoloAction>
          <HoloAction href={profile.resume}>Résumé</HoloAction>
        </div>

        <div className="ending__nav">
          <button className="ending__btn ending__btn--primary" onClick={onReturn} data-cursor="RETURN">
            Return to exploration
          </button>
          <button className="ending__btn" onClick={onRestart} data-cursor="RESTART">
            ↺ Restart the journey
          </button>
          <button className="ending__btn" onClick={onClassic} data-cursor="CLASSIC">
            ▤ Classic Mode
          </button>
        </div>

        <p className="ending__sig">
          {state.visited.length} regions discovered · Created by {profile.name}
        </p>
      </motion.div>
    </motion.div>
  );
}
