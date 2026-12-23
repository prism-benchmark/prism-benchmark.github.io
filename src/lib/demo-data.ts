import fs from "node:fs";
import path from "node:path";

/* eslint-disable @typescript-eslint/no-explicit-any -- Demo data is normalized from heterogeneous benchmark JSON files. */

const DATA_ROOT = path.resolve(process.cwd(), "data_demo");
const SOURCES = [
  "human",
  "sea",
  "tree",
  "reviewer2",
  "deepreview",
  "cyclereview",
] as const;
const DIMENSIONS = [
  "depth",
  "novelty",
  "flaws",
  "constructiveness",
] as const;

export type DemoSource = (typeof SOURCES)[number];
export type DemoDimension = (typeof DIMENSIONS)[number];

const DIMENSION_DIRS: Record<DemoDimension, string> = {
  depth: "depth_of_analysis",
  novelty: "novelty_verification",
  flaws: "flaw_identification",
  constructiveness: "constructiveness",
};

type JsonValue = Record<string, any>;

// Judge that produced a paper's outputs, unless data_demo/judges.json names another.
const DEFAULT_JUDGE = "Gemini 2.5 Flash Lite";

export type DemoPaper = {
  key: string;
  conference: string;
  paperId: string;
  title: string;
  judge: string;
  // The depth files that name their evaluator_model were graded with the pipeline's current prompt,
  // which rates how specific a premise is.
  gradesSpecificity: boolean;
  metadata: JsonValue | null;
};

// One cell of the comparison board. value is on a 0-1 scale; null means there is no comparable score.
export type DemoScore = { value: number | null; text: string; note?: string };

// records and availability are keyed by DemoPaper.key.
export type DemoDataset = {
  conferences: string[];
  papers: DemoPaper[];
  sources: DemoSource[];
  dimensions: DemoDimension[];
  records: Record<string, Record<string, Partial<Record<DemoDimension, any>>>>;
  availability: Record<string, Record<DemoSource, DemoDimension[]>>;
  scores: Record<string, Record<DemoSource, Partial<Record<DemoDimension, DemoScore>>>>;
};

function readJson(filePath: string): JsonValue | null {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as JsonValue;
}

function trimText(value: unknown, max = 420): string {
  if (typeof value !== "string") return "";
  const compact = value.replace(/\s+/g, " ").trim();
  return compact.length > max ? `${compact.slice(0, max - 1)}...` : compact;
}

function round(value: unknown, digits = 3): number | null {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const factor = 10 ** digits;
  return Math.round(number * factor) / factor;
}

function mean(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

// DoA as in the paper: harmonic mean of the premise ratio and the grounding score, averaged over reviews.
function depthOfAnalysis(argumentsList: JsonValue[]) {
  const reviews = new Map<string, JsonValue[]>();
  for (const item of argumentsList) {
    reviews.set(item.reviewer, [...(reviews.get(item.reviewer) ?? []), item]);
  }
  return mean(
    [...reviews.values()].map((items) => {
      const premises = items.filter((item) => item.role.toLowerCase() === "premise");
      const ratio = premises.length / items.length;
      const levels = premises.map((item) => item.grounding).filter((level) => level !== null);
      const grounding = (mean(levels) ?? 0) / 2;
      return ratio + grounding > 0 ? (2 * ratio * grounding) / (ratio + grounding) : 0;
    }),
  );
}

function scoreRecord(dimension: DemoDimension, record: any): DemoScore {
  const score = (value: number | null, note?: string): DemoScore => ({
    value,
    text: value === null ? "–" : value.toFixed(2),
    note,
  });
  if (dimension === "depth") return score(depthOfAnalysis(record.arguments));
  if (dimension === "novelty") {
    const finals = record.claims.map((claim: JsonValue) => claim.finalScore).filter((x: unknown) => typeof x === "number");
    const average = mean(finals);
    if (average !== null) return score((average + 2) / 4);
    return score(null, record.claims.length ? "No earlier paper to check against" : "No novelty claims");
  }
  if (dimension === "flaws") {
    const critical = record.issues.filter((issue: JsonValue) => issue.severity === "Critical");
    if (!critical.length) return score(null, "No critical flaws in the pool");
    const found = critical.filter((issue: JsonValue) => issue.foundBySystem).length;
    return { value: found / critical.length, text: `${found}/${critical.length}` };
  }
  return score(mean(record.reviewers.map((r: JsonValue) => r.metrics.MCS).filter((x: unknown) => typeof x === "number")));
}

function normalizeDepth(root: string, conference: string, source: DemoSource, paperId: string) {
  const raw = readJson(
    path.join(root, "depth_of_analysis", conference, source, `${paperId}.json`),
  );
  const reviewGroups = raw?.reviews_analysis ?? {};
  const argumentsList = Object.entries(reviewGroups).flatMap(([reviewer, args]) =>
    Array.isArray(args)
      ? args.flatMap((arg: JsonValue) => {
          const role = String(arg.role ?? "Unknown");
          if (role.toLowerCase() === "rebuttal") return [];
          return [
            {
              reviewer,
              id: String(arg.arg_id ?? ""),
              text: trimText(arg.argument, 520),
              role,
              aspect: String(arg.aspect ?? "Other"),
              grounding: round(arg.grounding_score, 0),
            },
          ];
        })
      : [],
  );

  if (!argumentsList.length) return null;

  const premises = argumentsList.filter((item) => item.role.toLowerCase() === "premise");
  const groundingCounts = premises.reduce<Record<string, number>>((acc, item) => {
    const key = item.grounding === null ? "unscored" : String(item.grounding);
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  return {
    evaluatorModel: raw?.evaluator_model ?? null,
    premiseRatio: round(premises.length / argumentsList.length),
    argumentCount: argumentsList.length,
    premiseCount: premises.length,
    groundingCounts,
    arguments: argumentsList,
  };
}

function normalizeNovelty(root: string, conference: string, source: DemoSource, paperId: string) {
  const base = path.join(root, "novelty_verification", conference, source, paperId);
  const task1 = readJson(path.join(base, "task1_result.json"));
  const task2 = readJson(path.join(base, "task2_result.json"));
  const task3 = readJson(path.join(base, "task3_result.json"));
  if (!task1 && !task2 && !task3) return null;

  const paper = task1?.paper ?? {};
  const claims = (task1?.review?.novelty_claims ?? []).map((claim: JsonValue) => {
    const aggregate = (task3?.aggregated ?? []).find(
      (item: JsonValue) => item.review_sentence_id === claim.claim_id,
    );
    const evidenceResults = (aggregate?.evidence_results ?? []) as JsonValue[];
    const labels = evidenceResults.reduce<Record<string, number>>(
      (acc: Record<string, number>, evidence: JsonValue) => {
        const label = String(evidence.label ?? "UNKNOWN");
        acc[label] = (acc[label] ?? 0) + 1;
        return acc;
      },
      {},
    );
    return {
      id: String(claim.claim_id ?? ""),
      text: trimText(claim.text, 520),
      stance: String(claim.stance ?? "unknown"),
      expectedEvidence: String(claim.evidence_expected ?? "unknown"),
      // The pipeline writes 0 when it retrieved nothing to check a claim against; that is not a verdict.
      finalScore: evidenceResults.length ? round(aggregate?.final_score) : null,
      labels,
      evidence: evidenceResults.slice(0, 4).map((item: JsonValue) => ({
        label: String(item.label ?? "UNKNOWN"),
        score: round(item.score),
        explanation: trimText(item.explanation, 260),
      })),
    };
  });

  return {
    task: trimText(paper.core_task, 260),
    contributions: (paper.contributions ?? []).slice(0, 4).map((item: JsonValue) => ({
      name: trimText(item.name, 140),
      description: trimText(item.description, 360),
      sourceHint: trimText(item.source_hint, 120),
    })),
    claims,
    priorWorks: (task2?.candidate_pool_top30 ?? []).slice(0, 8).map((item: JsonValue) => ({
      title: trimText(item.title, 170),
      year: item.year ?? null,
      venue: trimText(item.venue, 100),
      abstract: trimText(item.abstract, 280),
      url: typeof item.url === "string" ? item.url : "",
    })),
  };
}

function normalizeFlaws(root: string, conference: string, source: DemoSource, paperId: string) {
  const filePath = path.join(root, "flaw_identification", conference, source, `${paperId}.json`);
  const raw = readJson(filePath);
  if (!raw) return null;
  const evaluations = raw.evaluations?.evaluations ?? {};
  const quotes = new Map<string, JsonValue>(
    (raw.micro_flaws?.micro_flaws ?? []).map((flaw: JsonValue) => [flaw.flaw_id, flaw.raw_arguments ?? {}]),
  );
  // Files without a prioritization report have no issue bank; the flaws it is built from carry the same facts.
  const issues =
    raw.metrics_report?.cps?.Canonical_Issue_Bank?.issues ??
    (raw.micro_flaws?.micro_flaws ?? []).map((flaw: JsonValue) => ({
      issue_id: flaw.flaw_id,
      macro_topic: flaw.macro_topic,
      canonical_summary: flaw.core_summary,
    }));
  const validIssues = issues
    .filter((issue: JsonValue) => evaluations[issue.issue_id]?.is_valid !== false)
    .map((issue: JsonValue) => ({
      id: String(issue.issue_id ?? ""),
      severity: String(issue.shared_severity ?? evaluations[issue.issue_id]?.severity ?? "None"),
      topic: trimText(issue.macro_topic, 130),
      summary: trimText(issue.canonical_summary, 420),
      foundBySystem: "LLM_Reviewer" in (quotes.get(issue.issue_id) ?? {}),
      foundByHumans: Object.keys(quotes.get(issue.issue_id) ?? {}).filter((name) => name.startsWith("Human")),
      quote: trimText(quotes.get(issue.issue_id)?.LLM_Reviewer, 320),
    }))
    // The pipeline's totals leave out flaws it rated neither Critical nor Minor.
    .filter((issue: JsonValue) => issue.severity !== "None")
    .sort((a: JsonValue, b: JsonValue) => a.severity.localeCompare(b.severity));

  return {
    summary: raw.metrics_report?.cfi?.Ground_Truth_Summary ?? null,
    issues: validIssues,
    rankings: (raw.metrics_report?.cfi?.Reviewer_Rankings ?? [])
      .slice(0, 8)
      .map((row: JsonValue) => ({
        reviewer: String(row.Reviewer_ID ?? ""),
        criticalRecall: round(row.Critical_Recall),
        minorRecall: round(row.Minor_Recall),
        totalFound: round(row.Total_Valid_Flaws_Found, 0),
      }))
      .sort((a: JsonValue, b: JsonValue) => (b.criticalRecall ?? 0) - (a.criticalRecall ?? 0)),
  };
}

function normalizeConstructiveness(
  root: string,
  conference: string,
  source: DemoSource,
  paperId: string,
) {
  const filePath = path.join(root, "constructiveness", conference, source, `${paperId}.json`);
  const raw = readJson(filePath);
  if (!raw) return null;

  function mapComments(comments: JsonValue[]) {
    return comments.slice(0, 14).map((comment: JsonValue) => ({
      id: String(comment.arc_id ?? ""),
      section: String(comment.section ?? ""),
      type: String(comment.comment_type ?? ""),
      content: trimText(comment.content, 420),
      scores: [
        round(comment.D1_actionability, 0),
        round(comment.D2_specificity, 0),
        round(comment.D3_justification, 0),
        round(comment.D4_solution, 0),
        round(comment.D5_tone, 0),
      ],
    }));
  }

  let reviewers: { reviewerId: string; metrics: JsonValue; comments: ReturnType<typeof mapComments> }[];

  if (Array.isArray(raw.reviewers) && raw.reviewers.length > 0) {
    // Old format: multiple reviewers per file
    reviewers = raw.reviewers.map((r: JsonValue) => ({
      reviewerId: String(r.reviewer_id ?? ""),
      metrics: r.metrics ?? {},
      comments: mapComments(r.atomic_comments ?? []),
    }));
  } else {
    // New format: single reviewer per file with top-level fields
    const reviewerId = String(raw.reviewer_id ?? "");
    if (!reviewerId) return { metadata: raw.metadata ?? null, reviewers: [] };
    reviewers = [{
      reviewerId,
      metrics: raw.metrics ?? {},
      comments: mapComments(raw.atomic_comments ?? []),
    }];
  }

  return {
    metadata: raw.metadata ?? null,
    reviewers,
  };
}

function listDirs(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function discoverConferences(): string[] {
  const seen = new Set<string>();
  for (const dim of Object.values(DIMENSION_DIRS)) {
    for (const conf of listDirs(path.join(DATA_ROOT, dim))) {
      seen.add(conf);
    }
  }
  return Array.from(seen).sort();
}

function discoverPaperIds(conference: string): string[] {
  // depth_of_analysis files are named `${paperId}.json`;
  // novelty_verification has one subdirectory per paperId.
  const ids = new Set<string>();
  const depthRoot = path.join(DATA_ROOT, "depth_of_analysis", conference);
  for (const source of listDirs(depthRoot)) {
    for (const file of fs.readdirSync(path.join(depthRoot, source))) {
      if (file.endsWith(".json")) ids.add(file.replace(/\.json$/, ""));
    }
  }
  const noveltyRoot = path.join(DATA_ROOT, "novelty_verification", conference);
  for (const source of listDirs(noveltyRoot)) {
    for (const id of listDirs(path.join(noveltyRoot, source))) ids.add(id);
  }
  return Array.from(ids);
}

// Oral first, then spotlight, poster, reject.
function decisionRank(decision: unknown) {
  const text = String(decision ?? "").toLowerCase();
  if (text.includes("oral")) return 0;
  if (text.includes("spotlight")) return 1;
  if (text.includes("reject")) return 3;
  return text ? 2 : 4;
}

export function loadDemoDataset(): DemoDataset {
  const conferences = discoverConferences();
  const titles = (readJson(path.join(DATA_ROOT, "titles.json")) ?? {}) as Record<string, string>;
  const judges = (readJson(path.join(DATA_ROOT, "judges.json")) ?? {}) as Record<string, string>;
  const papers: DemoPaper[] = [];
  const records: DemoDataset["records"] = {};
  const availability: DemoDataset["availability"] = {};
  const scores: DemoDataset["scores"] = {};

  for (const conference of conferences) {
    const conferencePapers: DemoPaper[] = [];
    for (const paperId of discoverPaperIds(conference)) {
      const key = `${conference}/${paperId}`;
      records[key] = {};
      availability[key] = {} as Record<DemoSource, DemoDimension[]>;

      for (const source of SOURCES) {
        const entry: Partial<Record<DemoDimension, any>> = {};
        entry.depth = normalizeDepth(DATA_ROOT, conference, source, paperId);
        entry.novelty = normalizeNovelty(DATA_ROOT, conference, source, paperId);
        entry.flaws = normalizeFlaws(DATA_ROOT, conference, source, paperId);
        entry.constructiveness = normalizeConstructiveness(DATA_ROOT, conference, source, paperId);
        records[key][source] = entry;
        availability[key][source] = DIMENSIONS.filter((dimension) => {
          const value = entry[dimension];
          if (!value) return false;
          // For constructiveness, require actual reviewer data (not just metadata)
          if (dimension === "constructiveness") {
            return Array.isArray(value.reviewers) && value.reviewers.length > 0;
          }
          return true;
        });
      }

      scores[key] = Object.fromEntries(
        SOURCES.map((source) => [
          source,
          Object.fromEntries(
            availability[key][source].map((dimension) => [
              dimension,
              scoreRecord(dimension, records[key][source][dimension]),
            ]),
          ),
        ]),
      ) as DemoDataset["scores"][string];

      const metadata = records[key].human?.constructiveness?.metadata ?? null;
      conferencePapers.push({
        key,
        conference,
        paperId,
        title: metadata?.title ?? titles[paperId] ?? paperId,
        judge: judges[paperId] ?? DEFAULT_JUDGE,
        gradesSpecificity: Boolean(records[key].human?.depth?.evaluatorModel),
        metadata,
      });
    }
    conferencePapers.sort(
      (a, b) =>
        decisionRank(a.metadata?.decision) - decisionRank(b.metadata?.decision) ||
        a.paperId.localeCompare(b.paperId),
    );
    papers.push(...conferencePapers);
  }

  return {
    conferences: conferences.filter((c) => papers.some((p) => p.conference === c)),
    papers,
    sources: [...SOURCES],
    dimensions: [...DIMENSIONS],
    records,
    availability,
    scores,
  };
}
