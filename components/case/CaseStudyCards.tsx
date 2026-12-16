import Link from "next/link";
import { PROJECT_KINDS, PROJECT_KIND_LABELS } from "@/lib/schema";
import { kindClass, ProjectCard, type ProjectCardData } from "./ProjectCard";

export type CaseStudyCardData = ProjectCardData;

/**
 * The projects on the portfolio: the top projects as wide liquid-glass cards,
 * then the way to every project on /projects.
 */
export function CaseStudyCards({ studies, total }: { studies: CaseStudyCardData[]; total: number }) {
  if (studies.length === 0) return null;
  return (
    <section id="projects" className="druid-section pf-block" aria-labelledby="projects-title">
      <div className="druid-container">
        <div className="pf-block__head">
          <h2 id="projects-title" className="pf-block__title">
            Projects
          </h2>
          <a className="pf-back" href="#top">
            Back to the top
          </a>
        </div>
        <ul className="pc-list">
          {studies.map((study) => (
            <ProjectCard key={study.slug} study={study} variant="feature" />
          ))}
        </ul>

        {total > studies.length && (
          <div id="all-projects" className="pf-glass-card pc-more">
            <div>
              <h3 className="pc-more__title">See all projects</h3>
              <p>All {total} projects, grouped by kind.</p>
              <ul className="pc-more__kinds" aria-label="Kinds of project">
                {PROJECT_KINDS.map((kind) => (
                  <li key={kind} className={`pc__kind ${kindClass(kind)}`}>
                    {PROJECT_KIND_LABELS[kind]}
                  </li>
                ))}
              </ul>
            </div>
            <Link className="druid-button" href="/projects">
              See all projects
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 10h12M11 5l5 5-5 5" />
              </svg>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
