"use client";

import { useTheme } from "next-themes";
import { type RefObject, useEffect } from "react";

/**
 * Draw ```mermaid blocks inside rendered note HTML as diagrams.
 * The code block stays in place (hidden) so a failed render simply leaves it visible.
 */
export function useMermaid(ref: RefObject<HTMLElement | null>, html: string): void {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const blocks = [
      ...(ref.current?.querySelectorAll<HTMLPreElement>('pre[data-language="mermaid"]') ?? []),
    ];
    if (blocks.length === 0 || !resolvedTheme) return;

    let cancelled = false;
    const cleanups: Array<() => void> = [];

    async function draw() {
      // Loaded on demand: mermaid is large and most notes have no diagram.
      const { default: mermaid } = await import("mermaid");
      mermaid.initialize({
        startOnLoad: false,
        suppressErrorRendering: true,
        theme: resolvedTheme === "dark" ? "dark" : "neutral",
      });

      for (const [index, pre] of blocks.entries()) {
        try {
          // Shiki wraps each source line in its own element, so rebuild the newlines.
          const lines = [...pre.querySelectorAll("[data-line]")].map((l) => l.textContent ?? "");
          const { svg } = await mermaid.render(`mermaid-${index}`, lines.join("\n"));
          if (cancelled) return;

          const block = pre.closest<HTMLElement>("[data-rehype-pretty-code-figure]") ?? pre;
          const diagram = document.createElement("div");
          diagram.className = "my-6 flex justify-center overflow-x-auto";
          diagram.innerHTML = svg;
          block.insertAdjacentElement("beforebegin", diagram);
          block.hidden = true;
          cleanups.push(() => {
            diagram.remove();
            block.hidden = false;
          });
        } catch (error) {
          console.warn("Could not draw a mermaid diagram", error);
        }
      }
    }
    draw().catch((error: unknown) => console.warn("Could not load mermaid", error));

    return () => {
      cancelled = true;
      cleanups.forEach((clean) => clean());
    };
  }, [ref, html, resolvedTheme]);
}
