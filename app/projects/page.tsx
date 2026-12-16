import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { IndexDock } from "@/components/IndexDock";
import { LiquidBackground } from "@/components/LiquidBackground";
import { kindClass, ProjectCard } from "@/components/case/ProjectCard";
import { entryAnchor } from "@/lib/anchors";
import { caseStudies } from "@/lib/case-studies";
import { resume } from "@/lib/resume";
import { PROJECT_KINDS, PROJECT_KIND_LABELS, type ProjectKind } from "@/lib/schema";

export const metadata: Metadata = {
  title: `Projects — ${resume.profile.name}`,
  description: "Every project, grouped by kind: business development, health and wellness, and software and games.",
};

const groupId = (kind: ProjectKind | "other") => `kind-${kind}`;

/**
 * Every project, the portfolio's top five and the rest, as liquid-glass cards
 * in one section per kind. A project with no kind set goes last, under
 * "Other projects". The Index lists each section's projects and scrolls to
 * them.
 */
export default function ProjectsPage() {
  const projects = caseStudies().filter((s) => s.category === "project");
  const groups = [
    ...PROJECT_KINDS.map((kind) => ({
      kind: kind as ProjectKind | "other",
      label: PROJECT_KIND_LABELS[kind],
      items: projects.filter((p) => p.kind === kind),
    })),
    { kind: "other" as const, label: "Other projects", items: projects.filter((p) => !p.kind) },
  ].filter((g) => g.items.length > 0);

  const { profile } = resume;

  return (
    <div className="druid-root">
      <div className="pf-canvas" aria-hidden="true">
        <LiquidBackground />
      </div>

      <SiteHeader name={profile.name} variant="projects" />
      <IndexDock
        label="Browse the projects"
        items={groups.flatMap((g) =>
          g.items.map((p) => ({ id: entryAnchor("project", p.slug), label: p.title, group: g.label })),
        )}
        home={{ href: "/", label: "Home" }}
      />

      <main id="all">
        <header className="druid-container pa-head">
          <h1>All projects</h1>
          <p>
            Every project, grouped by kind: business development, health and wellness, and software and games.
          </p>
          {groups.length > 1 && (
            <ul className="pa-jump" aria-label="Kinds of project">
              {groups.map((g) => (
                <li key={g.kind}>
                  <a className={g.kind === "other" ? "" : kindClass(g.kind)} href={`#${groupId(g.kind)}`}>
                    <span className={g.kind === "other" ? "" : "pc__kind"}>{g.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </header>

        {groups.map((g) => {
          const titleId = `${groupId(g.kind)}-title`;
          return (
            <section
              key={g.kind}
              id={groupId(g.kind)}
              className={`druid-container pa-group ${g.kind === "other" ? "" : kindClass(g.kind)}`}
              aria-labelledby={titleId}
            >
              <div className="pa-group__head">
                <h2 id={titleId} className="pa-group__title">
                  {g.label}
                </h2>
                <p className="druid-caption pa-group__count">
                  {g.items.length} {g.items.length === 1 ? "project" : "projects"}
                </p>
              </div>
              <ul className="pc-grid">
                {g.items.map((p) => (
                  <ProjectCard key={p.slug} study={p} variant="compact" />
                ))}
              </ul>
            </section>
          );
        })}
      </main>

      <footer className="druid-container pa-foot">
        <div className="pf-glass-card pc-more">
          <div>
            <h2 className="pc-more__title">Case studies</h2>
            <p>Analysis and strategy for real companies are on the main page.</p>
          </div>
          <div className="pa-foot__actions">
            <Link className="druid-button druid-button--quiet" href="/#case-studies">
              See the case studies
            </Link>
            <Link className="druid-button" href="/">
              Back to the portfolio
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
