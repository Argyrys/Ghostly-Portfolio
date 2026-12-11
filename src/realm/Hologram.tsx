// Holographic interface chrome — the translucent sci-fi panels over the realm.

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";

export function Hologram({
  children,
  title,
  eyebrow,
  onClose,
  wide = false,
  side = "right",
}: {
  children: ReactNode;
  title: string;
  eyebrow?: string;
  onClose?: () => void;
  wide?: boolean;
  side?: "right" | "center";
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Move focus into the panel for keyboard users.
    const t = window.setTimeout(() => closeRef.current?.focus(), 140);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && onClose) {
        // Let nested overlays (e.g. case study) handle Escape first.
        if (document.querySelector(".case__panel")) return;
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [onClose]);

  return (
    <motion.div
      className={`holo holo--${side}${wide ? " holo--wide" : ""}`}
      role="dialog"
      aria-modal="false"
      aria-label={title}
      ref={panelRef}
      initial={{ opacity: 0, x: side === "right" ? 60 : 0, y: side === "center" ? 30 : 0, filter: "blur(10px)" }}
      animate={{ opacity: 1, x: 0, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, x: side === "right" ? 40 : 0, y: side === "center" ? 20 : 0, filter: "blur(8px)" }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="holo__scan" aria-hidden="true" />
      <div className="holo__edge" aria-hidden="true" />

      <header className="holo__head">
        <div>
          {eyebrow && <div className="holo__eyebrow">{eyebrow}</div>}
          <h2 className="holo__title">{title}</h2>
        </div>
        {onClose && (
          <button
            ref={closeRef}
            className="holo__close"
            onClick={onClose}
            aria-label="Close panel"
            data-cursor="CLOSE"
          >
            <span aria-hidden="true">✕</span>
          </button>
        )}
      </header>

      <div className="holo__body">{children}</div>

      <footer className="holo__foot" aria-hidden="true">
        <span />
        <span className="holo__foot-label">SIGNAL LOCKED · {title.toUpperCase()}</span>
        <span />
      </footer>
    </motion.div>
  );
}

/* ── Wraith dialogue subtitle ────────────────────────────────── */
export function WraithSubtitle({ line, id }: { line: string | null; id: number }) {
  return (
    <div className="wraith-sub" aria-live="polite">
      <AnimatePresence mode="wait">
        {line && (
          <motion.p
            key={`${id}-${line}`}
            className="wraith-sub__text"
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="wraith-sub__mark" aria-hidden="true">
              ◈
            </span>
            {line}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Small building blocks ───────────────────────────────────── */
export function HoloTag({ children }: { children: ReactNode }) {
  return <span className="holo-tag">{children}</span>;
}

export function HoloAction({
  children,
  onClick,
  href,
  primary = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  primary?: boolean;
}) {
  const cls = `holo-action${primary ? " holo-action--primary" : ""}`;
  if (href) {
    return (
      <a
        className={cls}
        href={href}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noreferrer noopener" : undefined}
        data-cursor={href.startsWith("http") ? "OPEN" : "GO"}
      >
        {children}
      </a>
    );
  }
  return (
    <button className={cls} onClick={onClick} data-cursor="SELECT">
      {children}
    </button>
  );
}
