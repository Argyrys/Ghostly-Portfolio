import { useRef, type CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import type { Project } from "../data";

type Props = {
  project: Project;
  featured: boolean;
  onOpen: () => void;
};

export default function ProjectCard({ project, featured, onOpen }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();

  function handleMove(event: React.PointerEvent<HTMLButtonElement>) {
    if (reduce || event.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const style = ref.current.style;
    style.setProperty("--rx", `${((0.5 - py) * 7).toFixed(2)}deg`);
    style.setProperty("--ry", `${((px - 0.5) * 9).toFixed(2)}deg`);
    style.setProperty("--glow-x", `${(px * 100).toFixed(1)}%`);
    style.setProperty("--glow-y", `${(py * 100).toFixed(1)}%`);
  }

  function handleLeave() {
    const style = ref.current?.style;
    if (!style) return;
    style.setProperty("--rx", "0deg");
    style.setProperty("--ry", "0deg");
    style.setProperty("--glow-x", "50%");
    style.setProperty("--glow-y", "50%");
  }

  return (
    <button
      ref={ref}
      type="button"
      className={featured ? "project-card project-card--featured" : "project-card"}
      style={{ "--project-accent": project.accent } as CSSProperties}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onClick={onOpen}
      aria-haspopup="dialog"
      data-cursor="OPEN DOSSIER"
    >
      <div className="project-card__media">
        {project.image ? (
          <img src={project.image} alt={project.imageAlt ?? project.title} loading="lazy" />
        ) : (
          <div className="project-card__placeholder">
            <span className="project-card__placeholder-mark">{project.placeholder}</span>
          </div>
        )}
      </div>

      <div className="project-card__body">
        <div className="project-card__meta">
          <span>
            {project.number} — {project.subtitle}
          </span>
          <span aria-hidden="true">↗</span>
        </div>

        <h3 className="display-font text-3xl font-medium tracking-tight">{project.title}</h3>

        <p className="text-sm leading-relaxed text-mist">{project.description}</p>

        <div className="project-card__stack">
          {project.stack.slice(0, 5).map((tech) => (
            <span key={tech} className="project-card__tag">
              {tech}
            </span>
          ))}
        </div>

        <span className="project-card__action">
          Open project dossier <span aria-hidden="true">→</span>
        </span>
      </div>
    </button>
  );
}
