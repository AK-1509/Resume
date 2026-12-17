import { abbreviateDegree, formatDuration } from "./format";
import type { Experience, Profile, Skill } from "./schema";

/* ---------------------------------------------------------------------------
 * The print model.
 *
 * Both the on-screen preview (HTML, measured to decide the fit) and the PDF
 * (@react-pdf/renderer) read their metrics from here. Two renderers is a
 * maintenance risk, so every number they could disagree about lives in this
 * file and neither is allowed a literal of its own.
 * ------------------------------------------------------------------------- */

/** US Letter at 96dpi, which is the CSS pixel grid. */
export const PAGE = {
  widthPx: 8.5 * 96, // 816
  heightPx: 11 * 96, // 1056
  marginPx: 0.5 * 96, // 48
} as const;

export const CONTENT_HEIGHT_PX = PAGE.heightPx - PAGE.marginPx * 2; // 960
export const CONTENT_WIDTH_PX = PAGE.widthPx - PAGE.marginPx * 2; // 720

/** 1pt = 1/72in; the page is measured at 96px/in. */
export const PT_TO_PX = 96 / 72;

/**
 * The density ladder.
 *
 * Auto-fit steps down through these in order and stops. It never goes below
 * the last one, never letterspace-squeezes, and never drops content — if step
 * 3 still overflows, the export reports what to cut instead.
 */
export type Density = {
  step: number;
  /** Body copy, in points. */
  bodyPt: number;
  leading: number;
  /** Space between sections, in points. */
  sectionGapPt: number;
};

export const DENSITY_LADDER: readonly Density[] = [
  { step: 0, bodyPt: 10.5, leading: 1.45, sectionGapPt: 16 },
  { step: 1, bodyPt: 10, leading: 1.4, sectionGapPt: 14 },
  { step: 2, bodyPt: 9.5, leading: 1.35, sectionGapPt: 12 },
  { step: 3, bodyPt: 9, leading: 1.3, sectionGapPt: 10 },
] as const;

export const FLOOR = DENSITY_LADDER[DENSITY_LADDER.length - 1];

/** Sizes that scale with the body, expressed as multiples of it. */
export const SCALE = {
  name: 2.1,
  sectionHeading: 1.0,
  entryTitle: 1.1,
  meta: 0.82,
} as const;

/**
 * One line item that can go on the page. Everything the site holds that can be
 * exported — a resume.json entry, a project page, a case-study page — is turned
 * into this shape first, so the dialog, the preview and the PDF each know about
 * one kind of thing and never about where it came from.
 */
export type ExportEntry = {
  /** Unique across every source. Resume ids are used as they are; a page's is
   *  `page-<slug>`, so the two can never collide. */
  id: string;
  type: ExportType;
  title: string;
  /** Empty when there is none. */
  organization: string;
  /** Empty when the source holds no location (a project page has none). */
  location: string;
  /** Dates, or a sprint length. Empty when the source holds neither: nothing
   *  is invented to fill the slot. */
  period: string;
  bullets: string[];
  /** A plain line under the title, with no bullet mark. Empty when none. */
  note: string;
  /**
   * The entry cut down to its degree, school, dates and GPA, used in place of the full
   * entry when the dialog's "degree, dates and GPA only" option is on. Only
   * education entries have one.
   */
  brief: { title: string; organization: string; note: string } | null;
  /** Whether the dialog ticks it at first. Only resume.json's own entries are,
   *  so the default export is still the one-page resume it always was. */
  defaultSelected: boolean;
};

export type ExportType = Experience["type"] | "case-study";

/** The fields of a project page that the export reads. */
export type ExportPage = {
  slug: string;
  category: "project" | "case-study";
  title: string;
  slugLine: string;
  role: { sprint: string; moves: string[] };
  keyFigure?: { value: string; label: string };
};

/** `**bold**` and `==highlight==` are page styling; a PDF line is plain text. */
function plain(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/==(.+?)==/g, "$1");
}

/** The resume.json entries, as they have always printed. */
export function resumeEntries(experiences: Experience[]): ExportEntry[] {
  return experiences.map((e) => ({
    id: e.id,
    type: e.type,
    title: e.title,
    organization: e.organization,
    location: e.location,
    period: formatDuration(e.startDate, e.endDate),
    bullets: e.responsibilities,
    note: "",
    brief:
      e.type === "education"
        ? {
            title: abbreviateDegree(e.title),
            organization: e.institution ?? e.organization,
            note: e.gpa ? `GPA: ${e.gpa}` : "",
          }
        : null,
    defaultSelected: true,
  }));
}

/**
 * A project page or case study as an entry: its one-line description, then the
 * moves the author wrote for it, or the key figure when it has no moves. Only
 * what the page already says; a page has no dates or location, so none appear.
 *
 * A page whose title matches a resume.json entry is left out: that entry is
 * the resume's own wording of the same work, and listing both would print it
 * twice.
 */
export function pageEntries(pages: ExportPage[], existing: ExportEntry[]): ExportEntry[] {
  const taken = new Set(existing.map((e) => e.title.trim().toLowerCase()));
  return pages
    .filter((p) => !taken.has(p.title.trim().toLowerCase()))
    .map((p) => {
      const moves = p.role.moves.map(plain);
      const figure = p.keyFigure ? [`${p.keyFigure.value} ${p.keyFigure.label}`] : [];
      return {
        id: `page-${p.slug}`,
        type: p.category,
        title: p.title,
        organization: "",
        location: "",
        period: p.role.sprint,
        bullets: [p.slugLine, ...(moves.length > 0 ? moves : figure)],
        note: "",
        brief: null,
        defaultSelected: false,
      };
    });
}

export type ExportSelection = {
  /** Entry ids to print, in print order. */
  order: string[];
  /** Skill ids to print on the Skills line. */
  skillIds: string[];
  includeLanguages: boolean;
  /** Print each education entry as its degree, school, dates and GPA only:
   *  no location or bullets. */
  briefEducation: boolean;
};

export type PrintModel = {
  profile: Profile;
  /** Grouped for printing, preserving the user's chosen order within each. */
  groups: { heading: string; entries: ExportEntry[] }[];
  skills: Skill[];
  languages: string[];
};

export const GROUP_HEADINGS: Record<ExportType, string> = {
  education: "Education",
  work: "Experience",
  project: "Projects",
  "case-study": "Case studies",
};

export const GROUP_ORDER: ExportType[] = ["education", "work", "project", "case-study"];

/**
 * Turns a selection into the exact content the page will render. Empty groups
 * are dropped rather than printed as a bare heading with nothing under it.
 */
export function buildPrintModel(
  profile: Profile,
  experiences: ExportEntry[],
  allSkills: Skill[],
  languages: string[],
  selection: ExportSelection,
): PrintModel {
  const byId = new Map(experiences.map((e) => [e.id, e]));
  const chosen = selection.order
    .map((id) => byId.get(id))
    .filter((e): e is ExportEntry => Boolean(e))
    .map((e) =>
      selection.briefEducation && e.brief
        ? { ...e, ...e.brief, location: "", bullets: [] }
        : e,
    );

  const groups = GROUP_ORDER.map((type) => ({
    heading: GROUP_HEADINGS[type],
    entries: chosen.filter((e) => e.type === type),
  })).filter((g) => g.entries.length > 0);

  return {
    profile,
    groups,
    skills: allSkills.filter((s) => selection.skillIds.includes(s.id)),
    languages: selection.includeLanguages ? languages : [],
  };
}

/**
 * `<Name>-Resume-<YYYY-MM>.pdf`
 *
 * Lives here rather than beside the PDF document so the dialog can name the
 * file without pulling @react-pdf/renderer into the bundle.
 */
export function pdfFilename(name: string): string {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const slug = name.trim().replace(/\s+/g, "-").replace(/[^A-Za-z0-9-]/g, "");
  return `${slug}-Resume-${month}.pdf`;
}

export type FitResult =
  | { fits: true; density: Density; heightPx: number }
  | { fits: false; density: Density; heightPx: number; overflowPx: number; advice: string };

/**
 * Turns an overflow measured at the floor density into something actionable.
 *
 * "Two bullets over" is useful; "content exceeds available height by 47px" is
 * not. The estimate is deliberately conservative — it rounds up, so following
 * the advice always clears the overflow rather than landing just short.
 */
export function overflowAdvice(
  overflowPx: number,
  density: Density,
  model: PrintModel,
): string {
  const lineHeightPx = density.bodyPt * PT_TO_PX * density.leading;
  const linesOver = Math.max(1, Math.ceil(overflowPx / lineHeightPx));

  const entries = model.groups.flatMap((g) => g.entries);
  const longest = [...entries].sort(
    (a, b) => b.bullets.join(" ").length - a.bullets.join(" ").length,
  )[0];

  const unit = linesOver === 1 ? "line" : "lines";
  const target = longest
    ? ` Deselect an experience, or shorten the bullets on ${
        longest.organization || longest.title
      }.`
    : " Deselect an experience.";

  return `About ${linesOver} ${unit} over a page at the smallest size allowed.${target}`;
}
