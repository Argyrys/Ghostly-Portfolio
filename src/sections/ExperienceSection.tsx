import { useEffect, useRef, type CSSProperties } from "react";
import MaskHeading from "../components/MaskHeading";
import Reveal from "../components/Reveal";
import { journey } from "../data";
import { gsap, motionOK, ScrollTrigger } from "../lib/anim";

export default function ExperienceSection() {
  const rootRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!motionOK()) return undefined;
    const root = rootRef.current;
    const fill = fillRef.current;
    if (!root || !fill) return undefined;

    const ctx = gsap.context(() => {
      // Progressive line drawing tied to scroll
      gsap.fromTo(
        fill,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top 74%",
            end: "bottom 80%",
            scrub: 0.5,
          },
        },
      );

      // Milestones rise as the line reaches them
      root.querySelectorAll<HTMLElement>(".timeline__item").forEach((item) => {
        gsap.from(item, {
          y: 48,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: item, start: "top 86%", once: true },
        });
        ScrollTrigger.create({
          trigger: item,
          start: "top 64%",
          toggleClass: { targets: item, className: "is-lit" },
        });
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section id="experience" className="section-space section-shell">
      <div className="decor decor--orbs" aria-hidden="true">
        <span data-speed="0.16" />
        <span data-speed="0.1" />
      </div>

      <Reveal>
        <div className="eyebrow">04 — Experience</div>
        <MaskHeading lines={["The journey", "so far."]} />
      </Reveal>

      <div className="timeline timeline--scrub mt-10 max-w-3xl" ref={rootRef}>
        <div className="timeline__rail" aria-hidden="true">
          <span className="timeline__fill" ref={fillRef} />
        </div>

        {journey.map((item, index) => (
          <article
            key={`${item.year}-${item.title}`}
            className="timeline__item"
            style={{ "--item-accent": item.accent } as CSSProperties}
          >
            <span className="timeline__node" aria-hidden="true" />
            <p
              className="text-[0.68rem] font-bold uppercase tracking-[0.16em]"
              style={{ color: item.accent }}
            >
              {item.year}
            </p>
            <h3 className="display-font mt-1 text-lg font-medium">{item.title}</h3>
            <p className="mt-1 text-sm text-mist">{item.description}</p>
            <span className="timeline__index" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
          </article>
        ))}
      </div>
    </section>
  );
}
