import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [active, setActive] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const ringX = useSpring(x, { stiffness: 420, damping: 34, mass: 0.5 });
  const ringY = useSpring(y, { stiffness: 420, damping: 34, mass: 0.5 });

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return undefined;

    setEnabled(true);
    document.documentElement.classList.add("has-custom-cursor");

    function onMove(event: PointerEvent) {
      x.set(event.clientX);
      y.set(event.clientY);
      const target = event.target as Element | null;
      const holder = target?.closest("[data-cursor]") ?? null;
      const interactive = Boolean(target?.closest("a, button, [role='button']"));
      setActive(Boolean(holder) || interactive);
      const next = holder?.getAttribute("data-cursor") ?? null;
      setLabel((current) => (current === next ? current : next));
    }

    function onLeave() {
      x.set(-100);
      y.set(-100);
      setLabel(null);
      setActive(false);
    }

    function onClear() {
      setLabel(null);
      setActive(false);
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("cursor:clear", onClear);
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("cursor:clear", onClear);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.documentElement.classList.remove("has-custom-cursor");
    };
  }, [x, y]);

  if (!enabled) return null;

  return (
    <>
      <motion.div className="cursor-reticle" style={{ x: ringX, y: ringY }} aria-hidden="true">
        <motion.div
          className={`cursor-reticle__ring ${label ? "is-label" : ""}`}
          style={{ x: "-50%", y: "-50%" }}
          animate={{
            scale: label ? 1 : active ? 1.7 : 1,
            opacity: label ? 1 : active ? 0.9 : 0.55,
          }}
          transition={{ duration: 0.22 }}
        >
          {label && (
            <motion.span
              key={label}
              className="cursor-reticle__label"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.18 }}
            >
              {label}
            </motion.span>
          )}
        </motion.div>
      </motion.div>
      <motion.div className="cursor-reticle" style={{ x, y }} aria-hidden="true">
        <div className={`cursor-reticle__dot ${label ? "is-hidden" : ""}`} />
      </motion.div>
    </>
  );
}
