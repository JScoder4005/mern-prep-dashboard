/**
 * Convert DevOps lessons (written for Obsidian + GitHub) into notes this app can render.
 * Pure functions, no I/O — `scripts/sync-devops.ts` does the reading and writing.
 *
 * Source layout:  "01 - Linux/01.02 - Linux Text Tools.md"
 * Output layout:  "11-DevOps-Linux/01-02-Linux-Text-Tools.md"
 */
import { posix } from "node:path";
import { parseSectionFolder, slugify } from "@/lib/content/slug";

// Lessons sit after the 10 interview sections, so subject 01 becomes section 11.
const SECTION_OFFSET = 10;

// The "DevOps-" prefix keeps slugs unique: the vault already has Docker and AWS sections.
const DEVOPS_SECTION_RE = /^\d{2}-DevOps-/;

/** True for section folders owned by the DevOps sync (so the vault sync leaves them alone). */
export function isDevopsSection(folder: string): boolean {
  return DEVOPS_SECTION_RE.test(folder);
}

/** "01 - Linux" -> "11-DevOps-Linux". Undefined for folders that are not subjects. */
export function toSectionFolder(folder: string): string | undefined {
  const match = /^(\d{2}) - (.+)$/.exec(folder);
  if (!match?.[1] || !match[2]) return undefined;
  const order = String(Number(match[1]) + SECTION_OFFSET).padStart(2, "0");
  return `${order}-DevOps-${match[2].trim().replace(/\s+/g, "-")}`;
}

/** "01.02 - Linux Text Tools.md" -> "01-02-Linux-Text-Tools.md". Undefined for ".00" indexes. */
export function toLessonFile(file: string): string | undefined {
  const match = /^(\d{2})\.(\d{2}) - (.+)\.md$/.exec(file);
  if (!match?.[1] || !match[2] || !match[3] || match[2] === "00") return undefined;
  return `${match[1]}-${match[2]}-${match[3].trim().replace(/[^A-Za-z0-9]+/g, "-")}.md`;
}

/**
 * Map every source path a lesson can link to onto its page in the app.
 * Paths missing from the map (setup notes, planned chapters) have no page.
 */
export function buildLinkMap(lessonPaths: string[]): Map<string, string> {
  const map = new Map<string, string>([
    ["README.md", "/"],
    ["00.00 - DevOps Index.md", "/"],
  ]);
  for (const path of lessonPaths) {
    const [folder = "", file = ""] = path.split("/");
    const section = toSectionFolder(folder);
    const lesson = toLessonFile(file);
    if (!section || !lesson) continue;
    const sectionSlug = parseSectionFolder(section).slug;
    map.set(path, `/notes/${sectionSlug}/${slugify(lesson.replace(/\.md$/, ""))}`);
    // "01 - Linux/01.00 - Linux Index.md" is the subject's chapter list.
    map.set(
      `${folder}/${folder.slice(0, 2)}.00 - ${folder.slice(5)} Index.md`,
      `/sections/${sectionSlug}`,
    );
  }
  return map;
}

/** Decode "%20" etc, but keep the raw text if a stray "%" makes it invalid. */
function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Point relative .md links at app pages; links with no page become plain text. */
function rewriteLinks(line: string, fromFolder: string, links: Map<string, string>): string {
  return line.replace(
    /\[([^\]]+)\]\((?!https?:|#|\/)([^)\s]+?\.md)(#[^)\s]*)?\)/g,
    (_full, label: string, target: string) => {
      const href = links.get(posix.join(fromFolder, safeDecode(target)));
      return href ? `[${label}](${href})` : label;
    },
  );
}

/** "> [!WARNING] Title" -> a bold label, since plain markdown has no callouts. */
function rewriteCallout(line: string): string[] {
  const match = /^>\s*\[!(\w+)\][+-]?\s*(.*)$/.exec(line);
  if (!match?.[1]) return [line];
  const type = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
  return [`> **${match[2] || type}**`, ">"];
}

/** Turn one lesson's source markdown into the note body stored in `content/`. */
export function convertLesson(
  markdown: string,
  fromFolder: string,
  links: Map<string, string>,
): string {
  const body = markdown
    .replace(/\r\n/g, "\n")
    .replace(/^---\n[\s\S]*?\n---\n+/, ""); // YAML properties are for Obsidian only
  const out: string[] = [];
  let fence: string | null = null;

  for (const line of body.split("\n")) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      if (!fence) fence = marker;
      else if (marker.startsWith(fence)) fence = null;
      out.push(line);
      continue;
    }
    // Code samples must stay exactly as written.
    if (fence) out.push(line);
    else out.push(...rewriteCallout(rewriteLinks(line, fromFolder, links)));
  }
  return out.join("\n");
}
