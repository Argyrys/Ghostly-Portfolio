import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion, type MotionStyle } from "framer-motion";
import type { Project } from "../data";

type Props = {
  project: Project | null;
  onClose: () => void;
};

export default function ProjectModal({ project, onClose }: Props) {
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!project) return undefined;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 80);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      window.clearTimeout(focusTimer);
    };
  }, [project, onClose]);

  const panelInitial = reduce
    ? { opacity: 0 }
    : { opacity: 0, scale: 0.93, y: 42, filter: "blur(12px)" };
  const panelAnimate = reduce
    ? { opacity: 1 }
    : { opacity: 1, scale: 1, y: 0, filter: "blur(0px)" };
  const panelExit = reduce
    ? { opacity: 0 }
    : { opacity: 0, scale: 0.96, y: 26, filter: "blur(8px)" };

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={onClose}
        >
          <motion.div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            style={{ "--project-accent": project.accent } as unknown as MotionStyle}
            initial={panelInitial}
            animate={panelAnimate}
            exit={panelExit}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              ref={closeRef}
              type="button"
              className="modal-close"
              onClick={onClose}
              aria-label="Close project details"
            >
              ✕
            </button>

            <div className="modal-grid">
              <div className="modal-media">
                {project.image ? (
                  <img src={project.image} alt={project.imageAlt ?? project.title} />
                ) : (
                  <div className="project-card__placeholder">
                    <span className="project-card__placeholder-mark">{project.placeholder}</span>
                  </div>
                )}
                <p className="modal-media__caption">{project.placeholderLabel}</p>
              </div>

              <div className="modal-body">
                <div className="eyebrow">
                  {project.number} — {project.subtitle}
                </div>

                <h3 id="project-modal-title" className="display-font text-4xl font-medium tracking-tight">
                  {project.title}
                </h3>

                <p className="text-sm leading-relaxed text-mist">{project.description}</p>

                <div>
                  <h4 className="modal-label">System highlights</h4>
                  <ul className="modal-highlights">
                    {project.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="modal-label">Stack</h4>
                  <div className="project-card__stack">
                    {project.stack.map((tech) => (
                      <span key={tech} className="project-card__tag">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  <a
                    className="signal-button signal-button--primary"
                    href={project.href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View repository <span aria-hidden="true">↗</span>
                  </a>
                  <button type="button" className="signal-button signal-button--ghost" onClick={onClose}>
                    Back to field
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
