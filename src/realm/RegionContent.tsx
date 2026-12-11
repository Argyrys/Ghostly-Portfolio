// Region content — every piece of real portfolio content, presented holographically.

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  profile,
  projects,
  skillGroups,
  journey,
  environments,
  type Project,
} from "../data";
import CaseStudy from "../components/CaseStudy";
import SkillConstellation from "../components/SkillConstellation";
import { Hologram, HoloTag, HoloAction } from "./Hologram";
import { useJourney } from "./store";
import { REGIONS, type RegionId } from "./config";

const ease = [0.16, 1, 0.3, 1] as const;

/* ── MY STORY ────────────────────────────────────────────────── */
function StoryPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<"intro" | "about" | "approach">("intro");
  const tabs = [
    { id: "intro", label: "Introduction" },
    { id: "about", label: "About me" },
    { id: "approach", label: "How I build" },
  ] as const;

  return (
    <Hologram title="My Story" eyebrow="REGION 01 · THE ARCHIVE OF SELF" onClose={onClose} wide>
      <div className="holo-tabs" role="tablist" aria-label="Story sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={`holo-tab${tab === t.id ? " is-active" : ""}`}
            onClick={() => setTab(t.id)}
            data-cursor="SELECT"
          >
            {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.4, ease }}
        >
          {tab === "intro" && (
            <div className="story-block">
              <p className="holo-lede">
                I'm <strong>{profile.name}</strong> — a {profile.role.toLowerCase()} based in{" "}
                {profile.location}. I build production apps end to end: the interface people touch,
                the services behind them, the intelligence layered on top, and the platform that
                keeps it all running.
              </p>
              <p className="holo-copy">
                The four environments I live in — <em>Interfaces, Services, Intelligence,
                Platform</em> — are the same four I've used to ship every project here. Pick any
                portal and you'll see one of them at work.
              </p>
              <div className="holo-meta">
                <HoloTag>{profile.role}</HoloTag>
                <HoloTag>{profile.location}</HoloTag>
                <HoloTag>{projects.length} projects</HoloTag>
                <HoloTag>{skillGroups.reduce((n, g) => n + g.skills.length, 0)} skills</HoloTag>
              </div>
            </div>
          )}

          {tab === "about" && (
            <div className="story-block">
              <div className="env-mini-grid">
                {environments.map((env, i) => (
                  <motion.article
                    key={env.id}
                    className="env-mini"
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.07, duration: 0.5, ease }}
                    style={{ ["--env-accent" as string]: env.accent }}
                  >
                    <div className="env-mini__idx">{String(i + 1).padStart(2, "0")}</div>
                    <h3>{env.name}</h3>
                    <p className="env-mini__detail">{env.detail}</p>
                    <p className="env-mini__note">{env.note}</p>
                  </motion.article>
                ))}
              </div>
            </div>
          )}

          {tab === "approach" && (
            <div className="story-block">
              <p className="holo-lede">
                Ship the whole slice. A feature isn't done at the button — it's done when the API,
                the data, the state, the tests, and the deployment all agree.
              </p>
              <ul className="holo-list">
                <li>
                  <strong>Interface first, never interface only.</strong> I design the interaction,
                  then build the path that makes it true.
                </li>
                <li>
                  <strong>Real data over placeholder.</strong> Every project here runs against a
                  real backend or a real API — no mockups pretending.
                </li>
                <li>
                  <strong>Own the deployment.</strong> CI, environments, and the boring parts are
                  part of the craft, not an afterthought.
                </li>
                <li>
                  <strong>Read the error.</strong> Most problems surrender to careful logging and
                  patience before they need clever code.
                </li>
              </ul>
              <div className="holo-actions">
                <HoloAction href={profile.github} primary>
                  View GitHub
                </HoloAction>
                <HoloAction href={profile.resume} primary>
                  Download résumé
                </HoloAction>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </Hologram>
  );
}

/* ── MY SKILLS ───────────────────────────────────────────────── */
function SkillsPanel({ onClose }: { onClose: () => void }) {
  const [activeSkill, setActiveSkill] = useState<{ name: string; note: string } | null>(null);
  const [focusedGroup, setFocusedGroup] = useState<string | null>(null);

  const active = skillGroups.find((g) => g.id === focusedGroup) ?? null;

  return (
    <Hologram title="The Instrument Constellation" eyebrow="REGION 02 · SKILLS" onClose={onClose} wide>
      <p className="holo-lede">
        Every creation begins with the tools and ideas behind it. Hover or focus a node — the
        readout speaks for it. {skillGroups.reduce((n, g) => n + g.skills.length, 0)} signals across{" "}
        {skillGroups.length} clusters.
      </p>

      <div className="skill-readout" aria-live="polite">
        <span className="skill-readout__label">
          {activeSkill
            ? `${active?.title ?? "Signal"} — signal readout`
            : `${skillGroups.length} clusters — signal readout`}
        </span>
        <span className="skill-readout__value">
          {activeSkill ? (
            <>
              <strong>{activeSkill.name}</strong>
              <span>{activeSkill.note}</span>
            </>
          ) : (
            <span>Select a node to read its signal.</span>
          )}
        </span>
      </div>

      <div className="constellation-wrap holo-constellation">
        <SkillConstellation
          groups={skillGroups}
          activeSkill={activeSkill}
          focusedGroup={focusedGroup}
          onSkill={setActiveSkill}
          onGroup={setFocusedGroup}
        />
      </div>

      <AnimatePresence>
        {active && (
          <motion.div
            className="skill-detail"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4, ease }}
          >
            <h3 style={{ color: active.accent }}>{active.title}</h3>
            <div className="skill-detail__grid">
              {active.skills.map((s) => (
                <div key={s.name} className="skill-detail__item">
                  <span className="skill-detail__name">{s.name}</span>
                  <span className="skill-detail__note">{s.note}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="skill-chips" aria-label="All skills">
        {skillGroups.flatMap((g) =>
          g.skills.map((s) => (
            <HoloTag key={`${g.id}-${s.name}`}>{s.name}</HoloTag>
          )),
        )}
      </div>
    </Hologram>
  );
}

/* ── MY PROJECTS ─────────────────────────────────────────────── */
function ProjectsPanel({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState<Project | null>(null);
  const [filter, setFilter] = useState<string>("all");

  // Filter by stack keyword — a nested branch within projects.
  const stackOptions = ["all", ...Array.from(new Set(projects.flatMap((p) => p.stack))).slice(0, 10)];
  const shown = filter === "all" ? projects : projects.filter((p) => p.stack.includes(filter));

  const stepOpen = (direction: -1 | 1) => {
    if (!open) return;
    const index = projects.findIndex((p) => p.id === open.id);
    const next = (index + direction + projects.length) % projects.length;
    setOpen(projects[next] ?? null);
  };

  return (
    <>
      <Hologram
        title="The Vault of Creations"
        eyebrow="REGION 03 · PROJECTS"
        onClose={onClose}
        wide
      >
        <p className="holo-lede">
          Beyond this portal lie the worlds I've created. Open any artifact for the full dossier —
          architecture, stack, and working links.
        </p>

        <div className="holo-filter" role="group" aria-label="Filter projects by technology">
          {stackOptions.map((opt) => (
            <button
              key={opt}
              className={`holo-chip${filter === opt ? " is-active" : ""}`}
              onClick={() => setFilter(opt)}
              aria-pressed={filter === opt}
              data-cursor="FILTER"
            >
              {opt === "all" ? "All" : opt}
            </button>
          ))}
        </div>

        <div className="vault-grid">
          <AnimatePresence mode="popLayout">
            {shown.map((project, i) => (
              <motion.button
                key={project.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: i * 0.05, duration: 0.45, ease }}
                className="vault-card"
                onClick={() => setOpen(project)}
                data-cursor="OPEN DOSSIER"
                style={{ ["--accent" as string]: project.accent }}
              >
                <span className="vault-card__num">{project.number}</span>
                <span className="vault-card__mark" aria-hidden="true">
                  {project.image ? (
                    <img src={project.image} alt="" loading="lazy" />
                  ) : (
                    <span className="vault-card__glyph">{project.placeholderLabel.slice(0, 2)}</span>
                  )}
                </span>
                <span className="vault-card__body">
                  <span className="vault-card__title">{project.title}</span>
                  <span className="vault-card__sub">{project.subtitle}</span>
                  <span className="vault-card__stack">
                    {project.stack.slice(0, 4).map((s) => (
                      <span key={s}>{s}</span>
                    ))}
                  </span>
                </span>
                <span className="vault-card__go" aria-hidden="true">
                  →
                </span>
              </motion.button>
            ))}
          </AnimatePresence>
        </div>

        {shown.length === 0 && (
          <p className="holo-empty">No artifacts match that filter. Try another signal.</p>
        )}
      </Hologram>

      <AnimatePresence>
        {open && <CaseStudy project={open} onClose={() => setOpen(null)} onStep={stepOpen} />}
      </AnimatePresence>
    </>
  );
}

/* ── MY EXPERIENCE ───────────────────────────────────────────── */
function ExperiencePanel({ onClose }: { onClose: () => void }) {
  return (
    <Hologram title="The Broken Bridge" eyebrow="REGION 04 · EXPERIENCE" onClose={onClose} wide>
      <p className="holo-lede">
        Follow the path of my journey — a bridge built plank by plank, each one a real step.
      </p>

      <ol className="holo-timeline">
        {journey.map((item, i) => (
          <motion.li
            key={`${item.year}-${item.title}`}
            className="holo-timeline__item"
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.09, duration: 0.5, ease }}
            style={{ ["--accent" as string]: item.accent }}
          >
            <span className="holo-timeline__node" aria-hidden="true" />
            <div className="holo-timeline__year">{item.year}</div>
            <div className="holo-timeline__content">
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>
          </motion.li>
        ))}
      </ol>
    </Hologram>
  );
}

/* ── CONTACT ─────────────────────────────────────────────────── */
function ContactPanel({ onClose }: { onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <Hologram title="The Gate of Signals" eyebrow="REGION 05 · CONTACT" onClose={onClose}>
      <p className="holo-lede">
        Every journey leads to a new beginning. Send a signal — I read everything.
      </p>

      <div className="contact-portal">
        <div className="contact-portal__email">
          <span className="contact-portal__label">Primary channel</span>
          <a href={`mailto:${profile.email}`} data-cursor="EMAIL" className="contact-portal__addr">
            {profile.email}
          </a>
        </div>

        <div className="holo-actions">
          <HoloAction href={`mailto:${profile.email}`} primary>
            Send an email
          </HoloAction>
          <HoloAction onClick={copyEmail}>{copied ? "Copied ✓" : "Copy address"}</HoloAction>
          <HoloAction href={profile.linkedin} primary>
            LinkedIn
          </HoloAction>
          <HoloAction href={profile.github}>GitHub</HoloAction>
          <HoloAction href={profile.resume}>Résumé</HoloAction>
        </div>

        <p className="contact-portal__note">
          Open to full-stack roles, product engineering, and collaborations across web, Android,
          and AI.
        </p>
      </div>
    </Hologram>
  );
}

/* ── THE HIDDEN ARCHIVE (secret region) ──────────────────────── */
function ArchivePanel({ onClose }: { onClose: () => void }) {
  return (
    <Hologram title="The Hidden Archive" eyebrow="SECRET REGION · YOU FOUND IT" onClose={onClose} wide>
      <p className="holo-lede">
        Some things are kept, not shown. This was kept — a complete index of everything in the
        realm, in one place.
      </p>

      <div className="archive-cols">
        <section>
          <h3>Creations</h3>
          <ul>
            {projects.map((p) => (
              <li key={p.id}>
                <span className="archive-idx">{p.number}</span>
                <span>
                  <strong>{p.title}</strong> — {p.subtitle}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3>Instruments</h3>
          <ul>
            {skillGroups.map((g) => (
              <li key={g.id}>
                <span className="archive-idx">{g.title}</span>
                <span>{g.skills.map((s) => s.name).join(" · ")}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3>Channels</h3>
          <ul>
            <li>
              <span className="archive-idx">Email</span>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </li>
            <li>
              <span className="archive-idx">GitHub</span>
              <a href={profile.github} target="_blank" rel="noreferrer noopener">
                {profile.github.replace("https://", "")}
              </a>
            </li>
            <li>
              <span className="archive-idx">LinkedIn</span>
              <a href={profile.linkedin} target="_blank" rel="noreferrer noopener">
                {profile.linkedin.replace("https://www.", "")}
              </a>
            </li>
            <li>
              <span className="archive-idx">Résumé</span>
              <a href={profile.resume}>Download PDF</a>
            </li>
          </ul>
        </section>
      </div>

      <div className="holo-actions">
        <HoloAction href={profile.resume} primary>
          Full résumé
        </HoloAction>
        <HoloAction href={`mailto:${profile.email}`}>Start a conversation</HoloAction>
      </div>
    </Hologram>
  );
}

/* ── Router ──────────────────────────────────────────────────── */
export function RegionContent({ region, onClose }: { region: RegionId; onClose: () => void }) {
  const { setFocus, wraithSay } = useJourney();

  const close = () => {
    setFocus(null);
    wraithSay(null);
    onClose();
  };

  switch (region) {
    case "story":
      return <StoryPanel onClose={close} />;
    case "skills":
      return <SkillsPanel onClose={close} />;
    case "projects":
      return <ProjectsPanel onClose={close} />;
    case "experience":
      return <ExperiencePanel onClose={close} />;
    case "contact":
      return <ContactPanel onClose={close} />;
    case "archive":
      return <ArchivePanel onClose={close} />;
    default:
      return null;
  }
}

/* ── Crossroads choice list (DOM twin of the 3D portals) ─────── */
export function CrossroadsChoices({
  onSelect,
  archiveRevealed,
  visited,
}: {
  onSelect: (r: RegionId) => void;
  archiveRevealed: boolean;
  visited: RegionId[];
}) {
  const paths: RegionId[] = ["story", "skills", "projects", "experience", "contact"];

  return (
    <motion.div
      className="crossroads"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.6, ease }}
      aria-label="Choose a path"
    >
      <p className="crossroads__hint">Every path reveals something different. Where shall we begin?</p>
      <div className="crossroads__grid">
        {paths.map((r, i) => (
          <motion.button
            key={r}
            className="crossroads__btn"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.08, duration: 0.5, ease }}
            onClick={() => onSelect(r)}
            data-cursor="ENTER"
            data-visited={visited.includes(r)}
          >
            <span className="crossroads__idx">{String(i + 1).padStart(2, "0")}</span>
            <span className="crossroads__label">{REGIONS[r].label}</span>
            <span className="crossroads__tag">{REGIONS[r].tagline}</span>
            {visited.includes(r) && (
              <span className="crossroads__seen" aria-label="Already visited">
                ✓
              </span>
            )}
          </motion.button>
        ))}
      </div>

      {archiveRevealed && (
        <motion.button
          className="crossroads__btn crossroads__btn--secret"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.6, ease }}
          onClick={() => onSelect("archive")}
          data-cursor="DISCOVER"
        >
          <span className="crossroads__idx">✦</span>
          <span className="crossroads__label">The Hidden Archive</span>
          <span className="crossroads__tag">{REGIONS.archive.tagline}</span>
        </motion.button>
      )}
    </motion.div>
  );
}
