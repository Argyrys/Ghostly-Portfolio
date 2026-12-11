import { useState, type CSSProperties } from "react";
import CharReveal from "../components/CharReveal";
import MagneticButton from "../components/MagneticButton";
import MaskHeading from "../components/MaskHeading";
import Reveal from "../components/Reveal";
import SkillConstellation from "../components/SkillConstellation";
import { skillGroups, type Skill } from "../data";

export default function SkillsSection() {
  const [activeSkill, setActiveSkill] = useState<Skill | null>(null);
  const [focusedGroup, setFocusedGroup] = useState<string | null>(null);

  const readout = activeSkill ?? skillGroups[0].skills[0];
  const readoutGroup =
    skillGroups.find((group) => group.skills.includes(readout)) ?? skillGroups[0];

  return (
    <section id="skills" className="section-space section-shell">
      <div className="decor decor--grid" aria-hidden="true" />

      <Reveal>
        <div className="eyebrow">02 — Skills</div>
        <MaskHeading lines={["Instruments", "in the field."]} />
        <p className="mt-5 max-w-2xl text-[0.98rem] leading-relaxed text-mist">
          A living map of the stack. Hover any node — or tap a category — to trace it back to the
          work it powers. No progress bars, no invented percentages.
        </p>
      </Reveal>

      <Reveal delay={0.1}>
        <div className="const-tabs" role="group" aria-label="Focus a skill category">
          <button
            type="button"
            className={`const-tab ${focusedGroup === null ? "is-active" : ""}`}
            onClick={() => setFocusedGroup(null)}
          >
            All signals
          </button>
          {skillGroups.map((group) => (
            <button
              key={group.id}
              type="button"
              className={`const-tab ${focusedGroup === group.id ? "is-active" : ""}`}
              style={{ "--tab-accent": group.accent } as CSSProperties}
              onClick={() => setFocusedGroup(focusedGroup === group.id ? null : group.id)}
            >
              {group.title}
            </button>
          ))}
        </div>
      </Reveal>

      <SkillConstellation
        groups={skillGroups}
        activeSkill={activeSkill}
        focusedGroup={focusedGroup}
        onSkill={setActiveSkill}
        onGroup={setFocusedGroup}
      />

      <Reveal delay={0.05}>
        <div className="skill-readout" aria-live="polite" style={{ "--chip-accent": readoutGroup.accent } as CSSProperties}>
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em]" style={{ color: readoutGroup.accent }}>
            {readoutGroup.title} — signal readout
          </p>
          <p className="display-font mt-2 text-lg">{readout.name}</p>
          <p className="mt-1 text-sm text-mist">{readout.note}</p>
        </div>
      </Reveal>

      <div className="skill-field mt-8">
        {skillGroups.map((group, groupIndex) => (
          <Reveal
            key={group.id}
            delay={groupIndex * 0.06}
            className={focusedGroup && focusedGroup !== group.id ? "is-dimmed" : undefined}
          >
            <div
              className="skill-group"
              style={{ "--group-accent": group.accent } as CSSProperties}
            >
              <div className="relative z-10 flex items-center justify-between gap-3">
                <h3 className="display-font text-xl font-medium">
                  <CharReveal text={group.title} />
                </h3>
                <span
                  className="text-[0.65rem] font-bold uppercase tracking-[0.16em]"
                  style={{ color: group.accent }}
                >
                  {String(groupIndex + 1).padStart(2, "0")}
                </span>
              </div>

              <div className="relative z-10 mt-4 flex flex-wrap gap-2">
                {group.skills.map((skill) => (
                  <MagneticButton key={skill.name} strength={0.22}>
                    <button
                      type="button"
                      className="skill-chip"
                      style={{ "--chip-accent": group.accent } as CSSProperties}
                      data-active={readout.name === skill.name}
                      onMouseEnter={() => setActiveSkill(skill)}
                      onFocus={() => setActiveSkill(skill)}
                    >
                      {skill.name}
                    </button>
                  </MagneticButton>
                ))}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
