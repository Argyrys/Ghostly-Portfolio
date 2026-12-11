import MaskHeading from "../components/MaskHeading";
import ProjectCard from "../components/ProjectCard";
import Reveal from "../components/Reveal";
import { projects, type Project } from "../data";

type Props = {
  onOpen: (project: Project) => void;
};

export default function ProjectsSection({ onOpen }: Props) {
  return (
    <section id="projects" className="section-space section-shell">
      <Reveal>
        <div className="eyebrow">03 — Projects</div>
        <MaskHeading lines={["Selected", "transmissions."]} />
        <p className="mt-5 max-w-2xl text-[0.98rem] leading-relaxed text-mist">
          Five systems built end to end. Open a dossier for the full breakdown — stack,
          architecture, and highlights.
        </p>
      </Reveal>

      <div className="project-grid mt-10">
        {projects.map((project, index) => (
          <Reveal key={project.id} delay={(index % 2) * 0.08}>
            <ProjectCard
              project={project}
              featured={index === 0}
              onOpen={() => onOpen(project)}
            />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
