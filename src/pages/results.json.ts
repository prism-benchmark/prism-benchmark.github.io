import type { APIRoute } from "astro";
import paper from "../paper.mdx?raw";

// Machine-readable copy of the macro-average table, read from the paper page so the two cannot drift.
export const GET: APIRoute = () => {
  const section = paper.split("### Macro-average PRISM scores")[1];
  const rows = (section?.match(/(?:^\|.*\r?\n)+/m)?.[0] ?? "")
    .trim()
    .split(/\r?\n/)
    .map((line) =>
      line
        .split("|")
        .slice(1, -1)
        // Drop bold marks and the <span>s that colour the header by skill.
        .map((cell) => cell.replace(/\*|<[^>]+>/g, "").trim()),
    );
  const [header, , ...body] = rows;
  if (!header || !body.length) {
    throw new Error("Macro-average table not found in paper.mdx");
  }

  return Response.json({
    title: "PRISM macro-average scores",
    source: "https://arxiv.org/abs/2605.26730",
    scope: "600 papers from ICLR 2026, ICML 2025 and NeurIPS 2025",
    note: "Mean and standard deviation under the primary judge (Gemini 2.5 Flash Lite). Scores lie in [0, 1]; higher is better.",
    reviewers: body.map(([reviewer, ...cells]) => ({
      reviewer,
      type: reviewer === "Human" ? "human" : "llm",
      scores: Object.fromEntries(
        cells.map((cell, i) => {
          const [mean, std] = cell.split("±").map(Number);
          return [header[i + 1], { mean, std }];
        }),
      ),
    })),
  });
};
