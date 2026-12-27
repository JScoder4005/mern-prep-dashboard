import { describe, expect, it } from "vitest";
import {
  buildLinkMap,
  convertLesson,
  isDevopsSection,
  toLessonFile,
  toSectionFolder,
} from "@/lib/content/devops";

const links = buildLinkMap([
  "01 - Linux/01.01 - Linux Command Line Basics.md",
  "01 - Linux/01.02 - Linux Text Tools.md",
  "07 - EKS and Monitoring/07.01 - EKS.md",
]);

describe("folder and file names", () => {
  it("numbers subjects after the interview sections", () => {
    expect(toSectionFolder("01 - Linux")).toBe("11-DevOps-Linux");
    expect(toSectionFolder("07 - EKS and Monitoring")).toBe("17-DevOps-EKS-and-Monitoring");
    expect(toSectionFolder("Templates")).toBeUndefined();
  });
  it("keeps chapters and skips indexes", () => {
    expect(toLessonFile("01.02 - Linux Text Tools.md")).toBe("01-02-Linux-Text-Tools.md");
    expect(toLessonFile("01.00 - Linux Index.md")).toBeUndefined();
    expect(toLessonFile("notes.md")).toBeUndefined();
  });
  it("recognises its own sections only", () => {
    expect(isDevopsSection("11-DevOps-Linux")).toBe(true);
    expect(isDevopsSection("07-Docker")).toBe(false);
  });
});

describe("convertLesson", () => {
  const convert = (md: string) => convertLesson(md, "01 - Linux", links);

  it("drops frontmatter but keeps later rules", () => {
    expect(convert("---\ntags: [a]\n---\n\n# T\n\n---\nend")).toBe("# T\n\n---\nend");
  });
  it("rewrites lesson, subject index and top index links", () => {
    expect(convert("[n](01.02%20-%20Linux%20Text%20Tools.md)")).toBe(
      "[n](/notes/devops-linux/01-02-linux-text-tools)",
    );
    expect(convert("[c](01.00%20-%20Linux%20Index.md)")).toBe("[c](/sections/devops-linux)");
    expect(convert("[i](../00.00%20-%20DevOps%20Index.md)")).toBe("[i](/)");
    expect(convert("[e](../07%20-%20EKS%20and%20Monitoring/07.01%20-%20EKS.md#top)")).toBe(
      "[e](/notes/devops-eks-and-monitoring/07-01-eks)",
    );
  });
  it("turns links without a page into text and leaves web links alone", () => {
    expect(convert("[later](01.03%20-%20Users.md)")).toBe("later");
    expect(convert("[w](https://example.com/a.md)")).toBe("[w](https://example.com/a.md)");
  });
  it("labels callouts", () => {
    expect(convert("> [!WARNING]\n> careful")).toBe("> **Warning**\n>\n> careful");
  });
  it("never edits code blocks", () => {
    const code = "```bash\n> [!NOTE]\n[a](01.02%20-%20Linux%20Text%20Tools.md)\n```";
    expect(convert(code)).toBe(code);
  });
});
