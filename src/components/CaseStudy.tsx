import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion, type MotionStyle } from "framer-motion";
import type { Project } from "../data";

type Props = {
  project: Project | null;
  onClose: () => void;
  onStep: (direction: -1 | 1) => void;
};

export default function CaseStudy({ project, onClose, onStep }: Props) {
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = project !== null;

  useEffect(() => {
    if (!open) return undefined;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") onStep(1);
      if (event.key === "ArrowLeft") onStep(-1);
    }

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new Event("cursor:clear"));
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 120);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      window.clearTimeout(focusTimer);
    };
  }, [open, onClose, onStep]);

  const panelInitial = reduce ? { opacity: 0 } : { opacity: 0, y: 70 };
  const panelAnimate = reduce ? { opacity: 1 } : { opacity: 1, y: 0 };
  const panelExit = reduce ? { opacity: 0 } : { opacity: 0, y: 50 };

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="case"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          onClick={onClose}
        >
          <motion.div
            className="case__panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="case-title"
            style={{ "--project-accent": project.accent } as unknown as MotionStyle}
            initial={panelInitial}
            animate={panelAnimate}
            exit={panelExit}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="case__bar">
              <p className="case__bar-title">
                <span>{project.number}</span> — {project.subtitle}
              </p>
              <button
                ref={closeRef}
                type="button"
                className="modal-close"
                onClick={onClose}
                aria-label="Close project details"
                data-cursor="CLOSE"
              >
                ✕
              </button>
            </header>

            <div className="case__scroll">
              <div className="case__hero">
                <div className="case__hero-media">
                  {project.image ? (
                    <motion.img
                      src={project.image}
                      alt={project.imageAlt ?? project.title}
                      initial={reduce ? false : { scale: 1.14 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                    />
                  ) : (
                    <div className="project-card__placeholder">
                      <span className="project-card__placeholder-mark">{project.placeholder}</span>
                    </div>
                  )}
                </div>
                <div className="case__hero-wash" />
                <motion.div
                  className="case__hero-copy"
                  initial={reduce ? false : { opacity: 0, y: 34 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  <p className="eyebrow">{project.placeholderLabel}</p>
                  <h3 id="case-title" className="display-font case__title">
                    {project.title}
                  </h3>
                  <span className="case__title-line" aria-hidden="true" />
                </motion.div>
              </div>

              <div className="case__body">
                <motion.div
                  className="case__main"
                  initial={reduce ? false : { opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.3 }}
                >
                  <p className="case__lede">{project.description}</p>

                  <h4 className="modal-label">System highlights</h4>
                  <ul className="case__highlights">
                    {project.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                </motion.div>

                <motion.aside
                  className="case__aside"
                  initial={reduce ? false : { opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.42 }}
                >
                  <h4 className="modal-label">Stack</h4>
                  <div className="project-card__stack">
                    {project.stack.map((tech) => (
                      <span key={tech} className="project-card__tag">
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="case__actions">
                    <a
                      className="signal-button signal-button--primary"
                      href={project.href}
                      target="_blank"
                      rel="noreferrer"
                      data-cursor="OPEN"
                    >
                      View repository <span aria-hidden="true">↗</span>
                    </a>
                    <button
                      type="button"
                      className="signal-button signal-button--ghost"
                      onClick={onClose}
                      data-cursor="BACK"
                    >
                      Back to field
                    </button>
                  </div>
                </motion.aside>
              </div>

              <nav className="case__nav" aria-label="Project navigation">
                <button type="button" className="case__step" onClick={() => onStep(-1)} data-cursor="PREV">
                  <span aria-hidden="true">←</span> Previous transmission
                </button>
                <button type="button" className="case__step case__step--next" onClick={() => onStep(1)} data-cursor="NEXT">
                  Next transmission <span aria-hidden="true">→</span>
                </button>
              </nav>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
