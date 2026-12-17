const MONTHS = [
  "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
  "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
] as const;

function parts(month: string): { year: string; month: string } {
  const [year, mm] = month.split("-");
  return { year, month: MONTHS[Number(mm) - 1] };
}

/**
 * Duration for a collapsed card, e.g. "MAY — AUG 2025", "SEP 2024 — APR 2025",
 * "JAN 2025 — PRESENT".
 *
 * Month precision matters here even though the card is the collapsed state:
 * "how long did you work there" has to be answerable without opening anything.
 * The repeated year is dropped when start and end share one, which keeps the
 * common summer-internship case short.
 */
export function formatDuration(startDate: string, endDate: string | null): string {
  const start = parts(startDate);
  if (endDate === null) return `${start.month} ${start.year} — PRESENT`;

  const end = parts(endDate);
  if (start.year === end.year) {
    return start.month === end.month
      ? `${start.month} ${start.year}`
      : `${start.month} — ${end.month} ${end.year}`;
  }
  return `${start.month} ${start.year} — ${end.month} ${end.year}`;
}

/** Degree names and their abbreviations, as printed on a short education line. */
const DEGREE_ABBREVIATIONS: [name: string, short: string][] = [
  ["Bachelor of Arts", "BA"],
  ["Bachelor of Science", "BS"],
  ["Bachelor of Fine Arts", "BFA"],
  ["Master of Arts", "MA"],
  ["Master of Science", "MS"],
  ["Master of Fine Arts", "MFA"],
  ["Master of Business Administration", "MBA"],
  ["Doctor of Philosophy", "PhD"],
];

/**
 * "Master of Science in Integrated Design" → "MS, Integrated Design".
 *
 * A display transform only, like formatDuration: resume.json keeps the
 * degree as the user wrote it. A title that names no degree in the table is
 * returned unchanged rather than guessed at.
 */
export function abbreviateDegree(title: string): string {
  const trimmed = title.trim();
  for (const [name, short] of DEGREE_ABBREVIATIONS) {
    if (trimmed.toLowerCase() === name.toLowerCase()) return short;
    const prefix = `${name} in `;
    if (trimmed.toLowerCase().startsWith(prefix.toLowerCase())) {
      return `${short}, ${trimmed.slice(prefix.length)}`;
    }
  }
  return trimmed;
}
