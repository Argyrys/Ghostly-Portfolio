import { motion, useReducedMotion } from "framer-motion";
import { splitChars } from "../lib/anim";

type Props = {
  text: string;
  className?: string;
  delay?: number;
};

export default function CharReveal({ text, className, delay = 0 }: Props) {
  const reduce = useReducedMotion();
  const chars = splitChars(text);

  if (reduce) {
    return <span className={className}>{text}</span>;
  }

  return (
    <motion.span
      className={`mask-line ${className ?? ""}`}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ staggerChildren: 0.032, delayChildren: delay }}
      aria-label={text}
    >
      {chars.map((char, index) => (
        <motion.span
          key={`${char}-${index}`}
          className="char"
          aria-hidden="true"
          variants={{
            hidden: { y: "112%" },
            shown: { y: "0%", transition: { duration: 0.75, ease: [0.16, 1, 0.3, 1] } },
          }}
        >
          {char === " " ? "\u00A0" : char}
        </motion.span>
      ))}
    </motion.span>
  );
}
