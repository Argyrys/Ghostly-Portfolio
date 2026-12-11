// Classic Mode — the same real content, conventional accessible layout.

import { motion } from "framer-motion";
import {
  profile,
  projects,
  skillGroups,
  journey,
  environments,
  type Project,
} from "../data";
import ProjectCard from "../components/ProjectCard";
import CaseStudy from "../components/CaseStudy";
import SkillConstellation from "../components/SkillConstellation";
import { useState } from "react";

const ease = [0.16, 1, 0.3, 1] as const;

export function ClassicMode({ onExitRealm }: { onExitRealm: () => void }) {
  const [openProject, setOpenProject] = useState<Project | null>(null);
  const [activeSkill, setActiveSkill] = useState<{ name: string; note: string } | null>(null);
  const [focusedGroup, setFocusedGroup] = useState<string | null>(null);

  const stepOpenProject = (direction: -1 | 1) => {
    if (!openProject) return;
    const index = projects.findIndex((p) => p.id === openProject.id);
    const next = (index + direction + projects.length) % projects.length;
    setOpenProject(projects[next] ?? null);
  };

  return (
    <div className="classic" id="classic-mode">
      {/* ── Header ── */}
      <header className="classic__hero">
        <nav className="classic__nav" aria-label="Primary">
          <a className="classic__logo" href="#classic-mode">
            <span className="classic__mark" aria-hidden="true">
              ◈
            </span>
            THE REALM OF DEATHLY CREATIONS
          </a>
          <ul>
            <li><a href="#classic-story">My Story</a></li>
            <li><a href="#classic-skills">Skills</a></li>
            <li><a href="#classic-projects">Projects</a></li>
            <li><a href="#classic-experience">Experience</a></li>
            <li><a href="#classic-contact">Contact</a></li>
            <li>
              <button onClick={onExitRealm} className="classic__enter" data-cursor="ENTER">
                Enter The Realm
              </button>
            </li>
          </ul>
        </nav>

        <div className="classic__intro">
          <p className="classic__eyebrow">Classic Mode · The same realm, plainly told</p>
          <h1>
            {profile.name}
            <span>{profile.role}</span>
          </h1>
          <p className="classic__lede">
            An exploration of imagination, technology, and the worlds I've created.
            Full-stack developer in {profile.location} — building production apps across
            web, Android, and AI. Same content, without the portals.
          </p>
          <div className="classic__actions">
            <a className="classic__btn classic__btn--primary" href={`mailto:${profile.email}`}>
              {profile.email}
            </a>
            <a className="classic__btn" href={profile.resume}>
              Résumé
            </a>
            <a className="classic__btn" href={profile.github} target="_blank" rel="noreferrer noopener">
              GitHub
            </a>
          </div>
        </div>
      </header>

      {/* ── Story ── */}
      <section id="classic-story" className="classic__section">
        <p className="classic__kicker">01 — My Story</p>
        <h2>Who I am</h2>
        <p>
          I'm {profile.name}, a {profile.role.toLowerCase()} based in {profile.location}. I build
          production apps end to end — the interface people touch, the services behind them, the
          intelligence layered on top, and the platform that keeps it all running.
        </p>

        <div className="classic__grid classic__grid--4">
          {environments.map((env) => (
            <article key={env.id} className="classic__card">
              <h3>{env.name}</h3>
              <p>{env.detail}</p>
              <p className="classic__muted">{env.note}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── Skills ── */}
      <section id="classic-skills" className="classic__section">
        <p className="classic__kicker">02 — My Skills</p>
        <h2>Tools and ideas</h2>
        <p className="classic__muted">
          {skillGroups.reduce((n, g) => n + g.skills.length, 0)} skills across {skillGroups.length} clusters.
          Nothing listed that I can't back up.
        </p>

        <div className="classic__constellation">
          <SkillConstellation
            groups={skillGroups}
            activeSkill={activeSkill}
            focusedGroup={focusedGroup}
            onSkill={setActiveSkill}
            onGroup={setFocusedGroup}
          />
        </div>

        <div className="classic__skill-list">
          {skillGroups.map((group) => (
            <div key={group.id} className="classic__card">
              <h3 style={{ color: group.accent }}>{group.title}</h3>
              <ul>
                {group.skills.map((s) => (
                  <li key={s.name}>
                    <strong>{s.name}</strong>
                    <span className="classic__muted">{s.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ── Projects ── */}
      <section id="classic-projects" className="classic__section">
        <p className="classic__kicker">03 — My Projects</p>
        <h2>Creations</h2>
        <div className="classic__projects">
          {projects.map((project, index) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.06, duration: 0.5, ease }}
            >
              <ProjectCard project={project} featured={index === 0} onOpen={() => setOpenProject(project)} />
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Experience ── */}
      <section id="classic-experience" className="classic__section">
        <p className="classic__kicker">04 — My Experience</p>
        <h2>The path</h2>
        <ol className="classic__timeline">
          {journey.map((item) => (
            <li key={`${item.year}-${item.title}`}>
              <span className="classic__year">{item.year}</span>
              <div>
                <h3>{item.title}</h3>
                <p className="classic__muted">{item.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Contact ── */}
      <section id="classic-contact" className="classic__section">
        <p className="classic__kicker">05 — Contact</p>
        <h2>Start a conversation</h2>
        <p>
          Email <a href={`mailto:${profile.email}`}>{profile.email}</a>
        </p>
        <div className="classic__actions">
          <a className="classic__btn classic__btn--primary" href={`mailto:${profile.email}`}>
            Send an email
          </a>
          <a className="classic__btn" href={profile.linkedin} target="_blank" rel="noreferrer noopener">
            LinkedIn
          </a>
          <a className="classic__btn" href={profile.github} target="_blank" rel="noreferrer noopener">
            GitHub
          </a>
          <a className="classic__btn" href={profile.resume}>
            Résumé
          </a>
        </div>
      </section>

      <footer className="classic__footer">
        <p>
          <strong>{profile.name}</strong> · Created for The Realm of Deathly Creations.
        </p>
        <button onClick={onExitRealm} className="classic__enter">
          Enter The Realm
        </button>
      </footer>

      <CaseStudy
        project={openProject}
        onClose={() => setOpenProject(null)}
        onStep={stepOpenProject}
      />
    </div>
  );
}
