import Link from "next/link";
import { entryAnchor } from "@/lib/anchors";
import type { CaseStudy } from "@/lib/schema";
import { DragScroller } from "./DragScroller";

export type CaseStudyRowData = Pick<CaseStudy, "slug" | "title" | "slugLine" | "tags">;

/** "Team of five" and "Solo project" say who did it, not what kind of work it was. */
const isTeamTag = (tag: string) => /^(team of|solo)/i.test(tag);

/**
 * The case studies: analysis and strategy done for real companies, as a strip
 * of cards on a brown band that scrolls sideways. A mouse drags the strip, the
 * rail under it is a scrollbar to grab, and the arrow buttons step through it
 * (see DragScroller).
 *
 * Each card is one link, named by the company, so it is one target with one
 * focus ring. It reads down: the company and the kind of work, then the
 * one-line summary.
 */
export function CaseStudyIndex({ studies }: { studies: CaseStudyRowData[] }) {
  if (studies.length === 0) return null;
  return (
    <section
      id="case-studies"
      className="druid-section on-brown pf-block cs-index"
      aria-labelledby="case-studies-title"
    >
      <div className="druid-container">
        <div className="pf-block__head">
          <div className="cs-index__intro">
            <h2 id="case-studies-title" className="pf-block__title">
              Case studies
            </h2>
            <p className="cs-index__lead">
              Analysis and strategy for real companies, from pricing and valuation to launch plans and social media.
            </p>
          </div>
          <a className="pf-back" href="#top">
            Back to the top
          </a>
        </div>
      </div>

      <DragScroller label="case studies">
        <ul className="cs-track">
          {studies.map((study) => {
            const titleId = `${study.slug}-card-title`;
            const kind = study.tags.filter((t) => !isTeamTag(t));
            return (
              <li key={study.slug} id={entryAnchor("case-study", study.slug)} className="cs-slide">
                <Link className="cs-card" href={`/projects/${study.slug}`} aria-labelledby={titleId} draggable={false}>
                  <h3 id={titleId} className="cs-card__title">
                    <span className="cs-card__title-text">{study.title}</span>
                  </h3>
                  {kind.length > 0 && (
                    <span className="cs-card__kind">
                      {kind.map((tag, i) => (
                        <span key={tag}>
                          {i > 0 && " · "}
                          <span className="cs-card__tag">{tag}</span>
                        </span>
                      ))}
                    </span>
                  )}
                  <span className="cs-card__slug">{study.slugLine}</span>
                  <span className="cs-card__go" aria-hidden="true">
                    Read the case study
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 10h12M11 5l5 5-5 5" />
                    </svg>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </DragScroller>
    </section>
  );
}
