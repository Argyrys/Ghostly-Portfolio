import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&";

type Props = {
  text: string;
  className?: string;
  stepMs?: number;
};

export default function ScrambleText({ text, className, stepMs = 45 }: Props) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (reduce) {
      setDisplay(text);
      return undefined;
    }

    let frame = 0;
    let revealed = 0;
    let last = 0;

    setDisplay(text.replace(/[^\s]/g, "·"));

    function tick(now: number) {
      if (!last) last = now;
      if (now - last >= stepMs) {
        last = now;
        revealed += 1;
        setDisplay(
          text
            .split("")
            .map((char, index) =>
              char === " " || index < revealed
                ? char
                : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
            )
            .join(""),
        );
      }
      if (revealed < text.length) {
        frame = window.requestAnimationFrame(tick);
      }
    }

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [text, reduce, stepMs]);

  return <span className={className}>{display}</span>;
}
