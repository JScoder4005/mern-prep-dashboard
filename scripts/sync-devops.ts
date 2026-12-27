/**
 * sync-devops — bring the DevOps lessons (JScoder4005/devops-notes) into `content/`.
 *
 * Runs nightly in .github/workflows/sync-devops.yml. To run it by hand:
 *   DEVOPS_DIR=/path/to/devops-notes pnpm sync-devops
 *
 * Only the "NN-DevOps-*" folders are replaced; the interview notes are never touched.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildLinkMap,
  convertLesson,
  isDevopsSection,
  toLessonFile,
  toSectionFolder,
} from "../src/lib/content/devops";

const DEVOPS_DIR = process.env.DEVOPS_DIR ?? "../devops-notes";
const CONTENT_DIR = join(process.cwd(), "content");

function findLessons(): string[] {
  return readdirSync(DEVOPS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && toSectionFolder(entry.name))
    .flatMap((entry) =>
      readdirSync(join(DEVOPS_DIR, entry.name))
        .filter((file) => toLessonFile(file))
        .map((file) => `${entry.name}/${file}`),
    )
    .sort();
}

function main(): void {
  const lessons = existsSync(DEVOPS_DIR) ? findLessons() : [];
  // Stop before deleting anything: an empty source means a wrong path, not "no lessons".
  if (lessons.length === 0) {
    console.error(`✗ No lessons found in ${DEVOPS_DIR}. Set DEVOPS_DIR to override.`);
    process.exit(1);
  }

  for (const folder of readdirSync(CONTENT_DIR)) {
    if (isDevopsSection(folder)) rmSync(join(CONTENT_DIR, folder), { recursive: true });
  }

  const links = buildLinkMap(lessons);
  for (const lesson of lessons) {
    const [folder = "", file = ""] = lesson.split("/");
    const section = toSectionFolder(folder);
    const target = toLessonFile(file);
    if (!section || !target) continue;
    const markdown = readFileSync(join(DEVOPS_DIR, lesson), "utf8");
    mkdirSync(join(CONTENT_DIR, section), { recursive: true });
    writeFileSync(join(CONTENT_DIR, section, target), convertLesson(markdown, folder, links));
    console.log(`  ${section}/${target}`);
  }
  console.log(`✓ Synced ${lessons.length} DevOps lessons → content/`);
}

main();
