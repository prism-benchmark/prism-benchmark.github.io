---
title: "PRISM Interactive Demo"
description: "Interactive PRISM demo for exploring peer-review benchmark outputs across depth, novelty, flaw detection, and constructiveness."
---

# PRISM Interactive Demo

**Compare six reviewers on one paper, then read the evidence behind each score.**

> This is the markdown companion to the HTML demo at
> `/demo`. The demo is static: each paper's results are an HTML fragment
> built from `data_demo/` and loaded when that paper is chosen.

## What you can do in the demo

1. **Pick a paper.** The demo has 11 submissions (ICLR 2026, ICML 2025,
   NeurIPS 2025): for each conference an Oral, a Spotlight (ICML and
   NeurIPS only), a Poster, and a Reject paper. DeepSeek V4.1 Flash judged
   the three Oral papers and Claude Haiku 5.5 the others, so compare scores
   within a paper, not across papers.
2. **Compare the reviewers.** One table scores the human reviews,
   Reviewer2, DeepReview, SEA, CycleReviewer and TreeReview on the four
   PRISM dimensions:
   - **Depth of Analysis**: DoA.
   - **Novelty Assessment**: NS, from claims checked against prior work.
   - **Flaw Identification**: critical flaws found, out of the verified
     flaws raised by the human reviews or by that system.
   - **Constructiveness**: MCS, from 0-2 ratings on actionability,
     specificity, justification, solution, tone.
3. **Open a score.** Read the statements, claims, flaws or comments behind
   it. Statements and flaws can be filtered, for example to missed flaws.
4. **Share a view.** The address keeps the paper, reviewer and dimension,
   as in `/demo#neurips2025/Rtd6GoJcoT/deepreview/flaws`.

## Data

The demo loads pre-computed JSON fixtures from `data_demo/`. Each fixture
follows the same shape as the pipeline output:

```json
{
  "paper_id": "iclr2026_...",
  "reviewer": "deepreview",
  "dimensions": {
    "depth": { "doa": 0.483, "premise_ratio": 0.62, "grounding": 0.78 },
    "novelty": { "score": 0.81, "support_rate": 0.74, "strict": 0.69 },
    "flaws": { "critical_recall": 0.51, "minor_recall": 0.42, "ncps": 0.93 },
    "constructiveness": { "mcs": 0.634 }
  }
}
```

(Exact keys vary by dimension; the demo surfaces the canonical metric
plus the supporting sub-scores.)

## How to use the markdown version

If you are an agent that prefers markdown, this page is intentionally
short — the value of the demo is the interactive HTML, not the prose.
For the full PRISM methodology, paper, and the authoritative
machine-readable capability descriptor, see:

- [Main paper page (markdown)](https://prism-benchmark.github.io/index.md)
- [Agent card](https://prism-benchmark.github.io/.well-known/agent-card.json)
- [API catalog](https://prism-benchmark.github.io/.well-known/api-catalog)
- [Skills index](https://prism-benchmark.github.io/.well-known/agent-skills/index.json)

## Back to paper

<https://prism-benchmark.github.io/>
