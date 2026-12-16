import Image from "next/image";
import Link from "next/link";
import { entryAnchor } from "@/lib/anchors";
import { PROJECT_KIND_LABELS, type CaseStudy } from "@/lib/schema";

export type ProjectCardData = Pick<CaseStudy, "slug" | "title" | "slugLine" | "tags" | "hero" | "role" | "kind">;

const RINGS = [70, 120, 170, 220, 270, 298];

/** The class that tints a card, or a section, with its kind's colour. */
export const kindClass = (kind: CaseStudy["kind"]) => (kind ? `pc--${kind}` : "");

function Arrow() {
  return (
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
  );
}

/**
 * One project as a liquid-glass card, tinted by its kind: ocean blue for
 * business development, light green for health and wellness, red for software
 * and games. The kind is also named on the card in words.
 *
 * `feature` is the wide card for a top project on the portfolio, its words at
 * the left and its picture at the right; `compact` is the smaller card on
 * /projects, its picture on top.
 *
 * The whole card is one link, named by its title, so it is one target with
 * one focus ring.
 */
export function ProjectCard({
  study,
  variant,
  headingLevel = 3,
}: {
  study: ProjectCardData;
  variant: "feature" | "compact";
  headingLevel?: 2 | 3;
}) {
  const { figure, image } = study.hero;
  const meta = [study.role.title.trim(), study.role.sprint.trim()].filter(Boolean).join(" · ");
  const titleId = `${study.slug}-card-title`;
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <li id={entryAnchor("project", study.slug)} className="pc-item">
      <Link
        className={`pc pc--${variant} ${kindClass(study.kind)}`}
        href={`/projects/${study.slug}`}
        aria-labelledby={titleId}
      >
        <div className="pc__text">
          {study.kind && <span className="pc__kind">{PROJECT_KIND_LABELS[study.kind]}</span>}
          <Heading id={titleId} className="pc__title">
            {study.title}
          </Heading>
          <p className="pc__slug">{study.slugLine}</p>
          {meta && <p className="druid-caption pc__meta">{meta}</p>}
          {study.tags.length > 0 && (
            <ul className="pf-skills" aria-label="About this project">
              {study.tags.map((tag) => (
                <li key={tag} className="druid-tag">
                  {tag}
                </li>
              ))}
            </ul>
          )}
          <span className="pc__cta" aria-hidden="true">
            See the project
            <Arrow />
          </span>
        </div>

        {/* The picture repeats what the link names, so it is decoration here. */}
        <div className="pc__art" aria-hidden="true">
          {image ? (
            <Image
              src={image.src}
              alt=""
              fill
              sizes={variant === "feature" ? "(min-width: 960px) 600px, 92vw" : "(min-width: 760px) 420px, 92vw"}
              className="pc__img"
            />
          ) : figure ? (
            <div className="pc__figure">
              <Image
                src={figure.src}
                alt=""
                width={figure.width}
                height={figure.height}
                sizes="(min-width: 960px) 260px, 46vw"
              />
            </div>
          ) : (
            <svg className="pc__rings" viewBox="0 0 600 600" fill="none">
              {RINGS.map((r) => (
                <circle key={r} cx="300" cy="300" r={r} stroke="currentColor" strokeWidth="1" />
              ))}
            </svg>
          )}
        </div>
      </Link>
    </li>
  );
}
