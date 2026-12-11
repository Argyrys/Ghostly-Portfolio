import { motion, useReducedMotion } from "framer-motion";

type Props = {
  lines: string[];
  className?: string;
};

export default function MaskHeading({ lines, className }: Props) {
  const reduce = useReducedMotion();

  return (
    <h2
      className={`display-font mt-4 text-4xl font-medium leading-[0.95] tracking-tight sm:text-5xl md:text-6xl ${className ?? ""}`}
    >
      {lines.map((line, index) =>
        reduce ? (
          <span key={line} className="mask-line">
            <span className="mask-word">{line}</span>
          </span>
        ) : (
          // whileInView lives on the unclipped line: a word translated 112% inside
          // overflow:hidden never intersects, so the inner word uses variants.
          <motion.span
            key={line}
            className="mask-line"
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, margin: "-12% 0px" }}
            transition={{ delayChildren: index * 0.1 }}
          >
            <motion.span
              className="mask-word"
              variants={{ hidden: { y: "112%" }, shown: { y: "0%" } }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            >
              {line}
            </motion.span>
          </motion.span>
        ),
      )}
    </h2>
  );
}
