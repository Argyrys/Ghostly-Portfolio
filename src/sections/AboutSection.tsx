import { type CSSProperties } from "react";
import CharReveal from "../components/CharReveal";
import MagneticButton from "../components/MagneticButton";
import Reveal from "../components/Reveal";
import MaskHeading from "../components/MaskHeading";
import { environments, profile, type Environment } from "../data";

function EnvironmentVisual({ type }: { type: Environment["visual"] }) {
  if (type === "planes") {
    return (
      <svg viewBox="0 0 160 96" className="env-visual" aria-hidden="true">
        <g className="env-planes">
          <rect x="34" y="14" width="92" height="34" rx="7" />
          <rect x="26" y="34" width="108" height="34" rx="7" />
          <rect x="18" y="54" width="124" height="34" rx="7" />
        </g>
      </svg>
    );
  }

  if (type === "requests") {
    return (
      <svg viewBox="0 0 160 96" className="env-visual" aria-hidden="true">
        <line x1="24" y1="48" x2="136" y2="48" className="env-line" />
        <circle cx="24" cy="48" r="7" className="env-node" />
        <circle cx="80" cy="48" r="7" className="env-node" />
        <circle cx="136" cy="48" r="7" className="env-node" />
        <circle cx="24" cy="48" r="4" className="env-pulse" />
      </svg>
    );
  }

  if (type === "neural") {
    return (
      <svg viewBox="0 0 160 96" className="env-visual" aria-hidden="true">
        <g className="env-neural">
          <line x1="34" y1="24" x2="80" y2="40" />
          <line x1="34" y1="48" x2="80" y2="40" />
          <line x1="34" y1="72" x2="80" y2="40" />
          <line x1="34" y1="24" x2="80" y2="62" />
          <line x1="34" y1="72" x2="80" y2="62" />
          <line x1="80" y1="40" x2="128" y2="48" />
          <line x1="80" y1="62" x2="128" y2="48" />
        </g>
        <circle cx="34" cy="24" r="6" className="env-node" />
        <circle cx="34" cy="48" r="6" className="env-node" />
        <circle cx="34" cy="72" r="6" className="env-node" />
        <circle cx="80" cy="40" r="7" className="env-node env-node--hot" />
        <circle cx="80" cy="62" r="7" className="env-node env-node--hot" />
        <circle cx="128" cy="48" r="8" className="env-node env-node--out" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 160 96" className="env-visual" aria-hidden="true">
      <g className="env-orbit">
        <circle cx="80" cy="48" r="36" />
        <circle cx="80" cy="12" r="5" className="env-node" />
      </g>
      <rect x="64" y="32" width="32" height="32" rx="8" className="env-cube" />
    </svg>
  );
}

function handleTilt(event: React.PointerEvent<HTMLElement>) {
  const element = event.currentTarget;
  if (event.pointerType !== "mouse") return;
  const rect = element.getBoundingClientRect();
  const px = (event.clientX - rect.left) / rect.width;
  const py = (event.clientY - rect.top) / rect.height;
  element.style.setProperty("--rx", `${((0.5 - py) * 6).toFixed(2)}deg`);
  element.style.setProperty("--ry", `${((px - 0.5) * 8).toFixed(2)}deg`);
  element.style.setProperty("--glow-x", `${(px * 100).toFixed(1)}%`);
  element.style.setProperty("--glow-y", `${(py * 100).toFixed(1)}%`);
}

function releaseTilt(event: React.PointerEvent<HTMLElement>) {
  const style = event.currentTarget.style;
  style.setProperty("--rx", "0deg");
  style.setProperty("--ry", "0deg");
  style.setProperty("--glow-x", "50%");
  style.setProperty("--glow-y", "50%");
}

export default function AboutSection() {
  return (
    <section id="about" className="section-space section-shell">
      <div className="decor decor--shafts" aria-hidden="true">
        <span data-speed="0.12" />
        <span data-speed="0.22" />
        <span data-speed="0.08" />
      </div>

      <div className="about-head">
        <Reveal>
          <div className="eyebrow">01 — About</div>
          <MaskHeading lines={["A story told", "in systems."]} />
        </Reveal>

        <div>
          <div className="mt-7 max-w-2xl space-y-5 text-[0.98rem] leading-relaxed text-mist">
            {profile.about.map((paragraph, index) => (
              <Reveal key={paragraph} delay={0.08 * index}>
                <p>{paragraph}</p>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.2}>
            <div className="mt-8 flex flex-wrap gap-3">
              <MagneticButton>
                <a className="signal-button signal-button--ghost" href={profile.resume} download data-cursor="SAVE">
                  Download résumé <span aria-hidden="true">↓</span>
                </a>
              </MagneticButton>
              <MagneticButton>
                <a
                  className="signal-button signal-button--ghost"
                  href={profile.github}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="OPEN"
                >
                  GitHub <span aria-hidden="true">↗</span>
                </a>
              </MagneticButton>
            </div>
          </Reveal>
        </div>
      </div>

      <Reveal delay={0.1}>
        <p className="env-lead">
          Every system I build moves through four environments — each with its own rules, its own
          failures, its own kind of clarity.
        </p>
      </Reveal>

      <div className="env-grid">
        {environments.map((env, index) => (
          <Reveal key={env.id} delay={index * 0.08}>
            <article
              className="env-card"
              style={{ "--env-accent": env.accent } as CSSProperties}
              onPointerMove={handleTilt}
              onPointerLeave={releaseTilt}
              data-cursor="INSPECT"
              tabIndex={0}
            >
              <div className="env-card__glow" aria-hidden="true" />
              <div className="env-card__top">
                <span className="env-card__index">{String(index + 1).padStart(2, "0")}</span>
                <EnvironmentVisual type={env.visual} />
              </div>
              <h3 className="display-font env-card__title">
                <CharReveal text={env.name} delay={0.05} />
              </h3>
              <p className="env-card__detail">{env.detail}</p>
              <p className="env-card__note">{env.note}</p>
            </article>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.15}>
        <p className="env-philosophy display-font">
          Interfaces earn attention. Services earn trust. Intelligence earns its place. Platform
          keeps it all running.
        </p>
      </Reveal>
    </section>
  );
}
