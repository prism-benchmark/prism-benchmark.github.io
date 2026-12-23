---
title: "PRISM: A Multi-Dimensional Benchmark for Evaluating LLM Peer Reviewers"
description: "PRISM - A multi-dimensional benchmark for evaluating LLM peer reviewers across depth, novelty, flaw detection, and constructiveness."
image: "/screenshot-light.png"
---

# PRISM: A Multi-Dimensional Benchmark for Evaluating LLM Peer Reviewers

**Authors:** Ngoc Phan Phuoc Loc, Toan Huynh La Viet, Thanh Tran Khanh, Duy A Nguyen, Tuan Anh Nguyen Pham, Thanh Nguyen, Nitesh V. Chawla, Wray Buntine, Kok-Seng Wong, Khoa D. Doan, Binh T. Nguyen

**Affiliations:** VinUniversity; University of Illinois, Urbana-Champaign; University of Notre Dame; Monash University

**Contact (co-corresponding):** khoa.dd@vinuni.edu.vn, binh.nt2@vinuni.edu.vn

**Accepted at ICLR 2027**

**arXiv:** https://arxiv.org/abs/2605.26730

**Code:** https://github.com/prism-benchmark/prism

**Dataset:** https://huggingface.co/datasets/anoyresearcher/prism_paper_data

**Resources:** [Agent card](https://prism-benchmark.github.io/.well-known/agent-card.json) · [API catalog](https://prism-benchmark.github.io/.well-known/api-catalog) · [Skills index](https://prism-benchmark.github.io/.well-known/agent-skills/index.json) · [Interactive demo](https://prism-benchmark.github.io/demo/) · [Scores as JSON](https://prism-benchmark.github.io/results.json) · [llms.txt](https://prism-benchmark.github.io/llms.txt)

## Abstract

The rapid growth in submissions to machine learning venues has strained peer review and intensified interest in LLM-based automated reviewers. Yet how well these systems catch scientific problems, compared with human reviewers, remains poorly understood: existing evaluations either reward similarity to human reviews, which are themselves incomplete, or assign holistic LLM-judge scores that cannot be traced to specific statements.

We introduce the **PRISM Benchmark** (**P**eer **R**eview **I**ntelligence via **S**tructured **M**ulti-dimensional assessment), a benchmark that evaluates human and LLM reviews on equal terms across four capabilities: **Depth of Analysis**, **Novelty Assessment**, **Flaw Identification & Major Issues Prioritization**, and **Multi-dimensional Constructiveness**. PRISM scores individual review statements, verifies flaws against the manuscript and novelty claims against independently retrieved literature, and measures flaw coverage against a verified pool of flaws from all reviewers rather than against human reviews alone. Applying PRISM to five automated reviewer systems and human reviews on 600 papers from ICLR, ICML and NeurIPS, we find that LLMs can match or exceed humans on individual dimensions, with higher critical-flaw recall and more actionable feedback, but no system dominates all dimensions, and only human review scores differ between accepted and rejected papers. *LLM reviewers are best understood as targeted supplements to human review, not standalone replacements.*
## Insights

1. LLM reviewers can match or exceed humans on individual dimensions: higher critical-flaw recall (Reviewer2) and more actionable feedback (DeepReview).
2. No single reviewer, LLM or human, dominates all four dimensions. Each system has a distinct specialization profile.
3. Only human review scores differ between accepted and rejected papers. LLM reviewers are best used as targeted supplements within a human-led pipeline, not as standalone replacements.

## Introducing PRISM

Major ML venues now receive tens of thousands of submissions, and LLMs are entering live reviewing. Yet common evaluations either reward similarity to human reviews, which are themselves incomplete and sometimes wrong, or assign holistic LLM-judge scores that cannot be traced to specific statements.

PRISM is grounded in the official reviewer guidelines of established machine learning venues and asks four questions:

| | Question |
|---|---|
| **RQ1 · Depth of Analysis** | Do reviewers engage with a paper's methodological and empirical claims in depth, or default to surface-level assessment? |
| **RQ2 · Novelty Assessment** | Are reviewers' novelty judgments grounded in prior literature, or do they rest on unverified or incorrect assertions? |
| **RQ3 · Flaw Identification & Prioritization** | How comprehensively do reviewers detect critical scientific flaws, and do they rank fatal methodological concerns above minor textual anomalies? |
| **RQ4 · Constructiveness** | How actionable, solution-oriented, and professionally calibrated is the reviewers' feedback? |

PRISM rests on four design choices:

- **Statement-level units.** Each pipeline extracts discrete units from the review (argument units, novelty claims, flaw arguments, atomic comments) instead of rating the review as a whole, so every score traces to specific sentences.
- **Evidence-based verification.** Flaws are verified against the manuscript, and novelty claims against independently retrieved literature.
- **A pooled verified reference.** Flaw coverage is measured against the verified flaws raised by *all* reviewers, human and LLM, not against the human reviews alone.
- **Established constructs.** Depth as argument structure and grounding, novelty as support relative to prior literature, prioritization as a graded ranking measure (NDCG), and constructiveness as comment-level attributes of peer-review discourse.

### How PRISM compares with other review evaluators

| Evaluator | Checks claims against manuscript | Checks novelty against literature | Credits valid issues no human raised | Human–AI comparison on equal terms | Traceable to review units |
|---|:---:|:---:|:---:|:---:|:---:|
| Overlap metrics (ROUGE, BLEU, BERTScore) | ✗ | ✗ | ✗ | ✗ | ✗ |
| Generic holistic / pairwise LLM judges | ✗ | ◐ | ✗ | ✗ | ✗ |
| ReviewEval | ✓ | ✗ | ◐ | ◐ | ◐ |
| ReviewBench | ◐ | ✗ | ◐ | ✗ | ✗ |
| CoCoReviewBench | ✗ | ✗ | ✗ | ✗ | ✓ |
| RevUtil | ✗ | ✗ | ✗ | ✓ | ✓ |
| PeeriScope / RottenReviews | ✗ | ✗ | ✗ | ✗ | ✗ |
| **PRISM (ours)** | ✓ | ✓ | ✓ | ✓ | ✓ |

✓ yes · ◐ partially · ✗ no

## What PRISM Measures

| Dimension | Unit scored | Checked against | Metric |
|-----------|-------------|-----------------|--------|
| **Depth** | Claim / premise (ADU) | Grounding: 0 vague, 1 manuscript, 2 literature | DoA |
| **Novelty** | Novelty claim | Prior work up to the submission year | NS, SR, SSR |
| **Flaws** | Flaw argument | Manuscript; Critical / Minor | Critical / Minor recall |
| **Priority** | Order of valid flaws | Severity (Critical 2, Minor 1) | nCPS |
| **Constructive** | Atomic comment (ARC) | Rubric D1–D5 (0–2 each) | MCS |

All metrics lie in [0, 1]; higher is better. The LLM judge only extracts and labels units; all scores are computed analytically from these labels.

## Methods
### Method 1: Depth of Analysis (DoA)

A high-quality review backs its critical claims with substantive evidence. PRISM breaks the core review sections (Summary, Strengths, Weaknesses) into **Argumentative Discourse Units (ADUs)**, classifies each by role (claim or premise) and aspect (novelty, methodology, experiments, clarity), and assesses the grounding level of each premise:

| Grounding Level | Meaning |
|-----------------|---------|
| **0: Vague or generic** | The premise is not tied to specific evidence. |
| **1: Manuscript-grounded** | The premise refers to concrete paper content. |
| **2: Literature-grounded** | The premise uses external scientific context. |

**Main score:** DoA is the harmonic mean of the **Premise Ratio** (share of ADUs that are premises) and the normalized **Grounding Score**, so a review must excel in both the proportion and the grounding of its evidence. Aspect labels do not enter the score; they show where reviewers direct their effort.
### Method 2: Novelty Assessment

A genuine novelty judgment must situate the paper within the prior literature. PRISM verifies whether a reviewer's novelty claims are supported or refuted by retrievable prior work.

**Extraction:** the paper's core task, contribution anchors, and key terms, plus the verbatim novelty claims in the review. **Retrieval:** deterministic Semantic Scholar queries, restricted to papers **published no later than the submission year** and diversified by Maximal Marginal Relevance, so a review is judged against the literature its author could have known. This retrieval is independent of any sources a reviewer system used. **Verification:** each claim–paper pair gets a score from −2 (Unsupported) through −1 (Understated), 0 (Ambiguous), +1 (Overstated) to +2 (Supported).

**Main score:** each claim aggregates its relevance-weighted top-3 candidates; NS = (mean claim score + 2) / 4, with Support Rate and Strict Support Rate as the fractions of partially and fully supported claims. NS measures grounding within the retrieved literature; it does not certify a manuscript's objective novelty.
### Method 3: Flaw Identification & Major-Issue Prioritization

Because the number of flaws in a manuscript is unobservable, PRISM builds a **pooled verified-flaw reference**: the union of all flaws raised in any human or LLM review of the paper, de-duplicated, and verified one by one against the manuscript. No agreement among reviewers is required: a flaw raised by a single reviewer is kept if the manuscript supports it. Each pooled flaw is labelled **Critical** (e.g., methodological errors, flawed proofs) or **Minor** (e.g., typos, formatting).

**Hallucination detection:** a flaw the verifier labels invalid (fabricated, a misreading of the paper, or an unreasonable request) is counted as hallucinated, excluded from the pool, earns no recall credit, and is reported separately.

**Main score:** severity-stratified recall measures coverage. The **normalized Critique Prioritization Score (nCPS)** is an NDCG-style score in which a Critical flaw counts twice as much as a Minor one; it equals 1 when all Critical flaws precede all Minor flaws. For example, the order Minor, Critical, Minor, Critical gives nCPS ≈ 0.864.
### Method 4: Multi-dimensional Constructiveness

A review's value also lies in helping authors improve. PRISM breaks the review into **Atomic Review Comments (ARCs)** and rates each on five dimensions, 0–2 each:

| Constructiveness Dimension | What It Checks |
|----------------------------|----------------|
| **D1 Actionability** | Does the comment give clear, implementable guidance? |
| **D2 Specificity** | Does it pinpoint concrete sections, equations, datasets, or claims? |
| **D3 Justification** | Is the critique backed by reasoning or evidence? |
| **D4 Solution** | Does it propose a path to improvement? |
| **D5 Tone** | Is the language professional and encouraging? |

**Main score:** the **Mean Constructiveness Score (MCS)** averages the comment-level scores, so a perfect MCS requires every comment to be specific, justified, actionable, and professionally toned.
## Experimental Setup

- **Dataset.** 200 manuscripts per venue-year from **ICLR 2026**, **ICML 2025**, and **NeurIPS 2025** (600 papers), stratified by decision (Reject, Poster, Spotlight, Oral). These are the most recently concluded venue-years, released after the reported training cutoffs of the reviewer systems and the judge where known, which reduces contamination.
- **Reviewers.** Five automated systems: supervised fine-tuning (SEA-E, CycleReviewer, DeepReview) and prompting (Reviewer2, TreeReview). Each receives the full paper; only DeepReview retrieves literature. The human baseline is the reviews submitted to each venue. Two general-purpose LLMs, Qwen3.6-27B and DeepSeek-V4.1-Flash, serve as naive single-prompt reviewers on a 60-paper subset.
- **Judge.** Gemini 2.5 Flash Lite (temperature 0) for all extraction and labeling; Claude Haiku 5.5 and GPT-5.6-Sol serve as additional judges for robustness checks.

## Validating PRISM

Because PRISM scores units through individual judgments, each judgment and each pipeline stage is validated directly, and the system-level conclusions are re-tested under different judges and prompts.
**Agreement with experts.** Twenty experienced researchers re-scored the pre-extracted units of 30 papers using the judge's definitions.

| Task (dimension) | κ (weighted) | Agreement |
|---|:---:|:---:|
| Aspect ID (DoA) | 0.699 | 77.9% |
| Grounding (DoA) | 0.482 | 98.4%† |
| Novelty score | 0.345 | 74.8%† |
| Aspect class. (Flaw) | 0.514 | 63.5% |
| Severity (Flaw) | 0.347 | 100%† |
| Validity (Flaw) | 0.875 (F1) | 76.8% |
| D1–D5 (Constr.) | 0.14–0.52 | 89–99%† |

† within one on ordinal scales.
**Stage-wise extraction audit.** Precision of extracted units and share of reviews with at least one missed important unit.

| Stage | Precision [95% CI] | ≥1 omission |
|---|:---:|:---:|
| Flaw arguments | 90% [85, 95] | 25% |
| Constr. ARCs | 90% [86, 93] | 37% |
| DoA ADUs | 85% [75, 93] | 37% |
| Novelty claims | 42% [32, 55] | 35% |

Single-reviewer flaws are not penalized: the verifier keeps 94.2% of them vs. 96.4% of multi-reviewer flaws.
**Robustness to the judge and to the prompt.** *W*: Kendall's W over the five automated systems ranked by three judges. τ: Kendall's τ between the original ranking and paraphrased (P1) or definition-only (P2) prompts; the noise floor re-runs the original prompts.

| Metric | W across 3 judges | τ vs. original (P1 / P2) | τ noise floor |
|---|:---:|:---:|:---:|
| Critical recall | 0.87 | 0.867 / 0.867 | 0.600 |
| Minor recall | 0.96 | 0.733 / 1.000 | 0.867 |
| Constructiveness (MCS) | 0.82 | 0.867 / 0.600 | 0.867 |
| Novelty (NS) | 0.80 | 0.200 / 0.733 | −0.200 |
| Depth (DoA) | 0.78 | 0.867 / 0.067 | 0.067 |
| Prioritization (nCPS) | 0.61 | 0.200 / 0.733 | 0.067 |

The leading system is unchanged across judges for Critical and Minor recall (Reviewer2), Constructiveness (DeepReview), and Novelty (SEA). DoA and prioritization are more judge- and prompt-sensitive, so conclusions on those two axes are stated with care.

## Results: LLM Reviewers vs. Human Reviews

Across **600 papers** from ICLR 2026, ICML 2025, and NeurIPS 2025, LLM reviewers match or exceed humans on individual dimensions, but no single system dominates all four.

### Macro-average PRISM scores

| Reviewer | Depth of Analysis | Novelty | Critical Recall | Minor Recall | Prioritization | Constructiveness |
|----------|:---:|:---:|:---:|:---:|:---:|:---:|
| **Human** | 0.493 ± 0.062 | 0.802 ± 0.195 | 0.311 ± 0.158 | 0.253 ± 0.080 | 0.975 ± 0.043 | 0.556 ± 0.072 |
| CycleReviewer | **0.483** ± 0.135 | 0.789 ± 0.217 | 0.223 ± 0.294 | 0.179 ± 0.141 | 0.969 ± 0.114 | 0.530 ± 0.112 |
| DeepReview | 0.481 ± 0.132 | 0.769 ± 0.206 | 0.349 ± 0.325 | 0.231 ± 0.143 | 0.967 ± 0.076 | **0.636** ± 0.087 |
| Reviewer2 | 0.363 ± 0.137 | 0.800 ± 0.214 | **0.644** ± 0.304 | **0.470** ± 0.181 | 0.972 ± 0.052 | 0.586 ± 0.096 |
| SEA | 0.397 ± 0.151 | **0.854** ± 0.188 | 0.197 ± 0.252 | 0.208 ± 0.118 | **0.984** ± 0.055 | 0.491 ± 0.085 |
| TreeReview | 0.339 ± 0.116 | 0.813 ± 0.209 | 0.245 ± 0.302 | 0.316 ± 0.142 | 0.977 ± 0.044 | 0.495 ± 0.130 |

Mean ± std under the primary judge. Bold marks the best automated system on each metric.

### Key Findings

- **Depth of Analysis:** human reviews rank at or near the top under all three judges (0.493). DeepReview (0.481) and CycleReviewer (0.483) closely match this level through a high Premise Ratio. TreeReview spends about 26% of its effort on formatting and clarity.
- **Novelty Assessment:** SEA scores highest (0.854 vs. 0.802 for humans) and leads under all three judges. NS measures grounding within the retrieved literature, not objective novelty: SEA calls the contribution *Novel* in 83% of claims vs. 62% for humans, a tendency to endorse novelty rather than human-level judgment.
- **Flaw Identification:** Reviewer2 is an exhaustive flaw scanner, with Critical recall 0.644 and Minor recall 0.470 vs. 0.311 and 0.253 for humans, at a low hallucination rate (~3.6%). CycleReviewer's hallucination rate (~16.2%) signals a precision deficit.
- **Prioritization:** all reviewers, including humans, reach near-identical nCPS (≈ 0.97), and nCPS rankings are judge- and prompt-sensitive, so no ranking conclusion is drawn from it.
- **Constructiveness:** DeepReview is the most constructive (0.636 vs. 0.556 for humans), leading on Actionability and Solution. Human reviews identify problems but rarely propose fixes.
### Accept vs. Reject: do scores track paper quality?

Comparing each reviewer's scores for accepted vs. rejected papers (two-sided Mann-Whitney U, Holm-corrected):

- **Human** review scores differ with the eventual decision. Reviews of accepted papers receive higher Novelty Scores (Δ = +0.051\*) and tighter Prioritization (Δ = +0.006\*\*\*), while reviews of rejected papers recover more pooled Critical (Δ = −0.049\*\*\*) and Minor (Δ = −0.018\*\*) flaws.
- **The five automated systems** are overwhelmingly non-significant: only DeepReview's Prioritization differs (Δ = +0.011\*\*\*).

Although LLM reviewers match or exceed humans on isolated dimensions, they apply a largely uniform standard regardless of merit.

### Single-prompt LLM baselines

On a 60-paper subset, naive single-prompt reviewers are competitive on some dimensions but not across the board. DeepSeek-V4.1-Flash reaches Critical/Minor recall of 0.685/0.529 and constructiveness of 0.645 (on par with DeepReview, 0.647), but has the lowest nCPS (0.949) and stays below human reviews on depth (0.410 vs. 0.481); Qwen3.6-27B has the lowest novelty score (0.775). No reviewer, naive or specialized, dominates all dimensions.

## How to Use the PRISM Benchmark

Since no single system dominates all four dimensions, the evidence points toward a targeted ensemble within a human-assisted pipeline.

| Need | Use |
|------|-----|
| Find more verified flaws | Reviewer2 (highest recall of verified flaws) |
| Draft constructive feedback | DeepReview (highest actionability and solution density) |
| Check novelty claims against literature | SEA (highest literature support) |
| Make the final decision | Human reviewers |

PRISM makes such recommendations testable: for example, an LLM-proposed flaw list validated by a human should raise Critical recall without raising the hallucination rate.

### Strengths and weaknesses by system

| System | Strength | Weakness |
|--------|----------|----------|
| **Reviewer2** | Highest flaw recall, ~3.6% hallucination | Rarely proposes fixes |
| **DeepReview** | Most constructive feedback | Most skeptical on novelty |
| **SEA** | Best-supported novelty claims | Endorses novelty (83%); low constructiveness |
| **CycleReviewer** | Depth close to human reviews | ~16.2% hallucinated flaws |
| **TreeReview** | Strong Minor-flaw recall | Lowest depth; ~26% effort on formatting |

### Limitations

PRISM scores should be read according to the nature of each dimension. Evidence-grounded judgments such as flaw validity agree strongly with experts, and Flaw Recall comparisons are consistent across judges and prompts. Depth and Constructiveness depend on how arguments and comments are interpreted, although the main Constructiveness comparisons remain stable. Novelty depends on the coverage and quality of retrieved literature, and Prioritization is near ceiling. PRISM is best used to identify and analyze specific reviewing capabilities rather than to establish a definitive overall ranking of reviewers; its applicability beyond ML/AI venues remains to be examined.

## Related Systems

PRISM belongs to public benchmarks and reviewer-assistance projects that emphasize inspectable evaluation. Related systems include [Reviewer2](https://arxiv.org/abs/2402.10886), [SEA](https://aclanthology.org/2024.findings-emnlp.595/), [DeepReview](https://arxiv.org/abs/2503.08569), [TreeReview](https://aclanthology.org/2025.emnlp-main.790/), and [CycleReviewer](https://arxiv.org/abs/2411.00816).

## BibTeX

```bibtex
@article{prism2026,
  title={PRISM: A Multi-Dimensional Benchmark for Evaluating LLM Peer Reviewers},
  author={Loc, Ngoc Phan Phuoc and La Viet, Toan Huynh and Khanh, Thanh Tran and Nguyen, Duy A and Pham, Tuan Anh Nguyen and Nguyen, Thanh and Chawla, Nitesh V. and Buntine, Wray and Wong, Kok-Seng and Doan, Khoa D. and Nguyen, Binh T.},
  journal={arXiv preprint},
  year={2026}
}
```
