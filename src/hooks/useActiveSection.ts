import { useEffect, useState } from "react";

export function useActiveSection(sectionIds: string[], enabled: boolean) {
  const [active, setActive] = useState(sectionIds[0] ?? "");
  const key = sectionIds.join(",");

  useEffect(() => {
    if (!enabled) return undefined;

    const ids = key.split(",").filter(Boolean);
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => Boolean(element));

    if (!sections.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]?.target.id) setActive(visible[0].target.id);
      },
      {
        rootMargin: "-28% 0px -58% 0px",
        threshold: [0, 0.15, 0.35, 0.6],
      },
    );

    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, [enabled, key]);

  return active;
}
