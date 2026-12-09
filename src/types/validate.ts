import type {
  AnalysisResult,
  Claim,
  Company,
  MarketEvent,
  Provenance,
  Source,
} from "./domain";
import type { EvidenceItem, ResearchRun } from "./research";

/**
 * Small hand-written validators. No runtime dependency is added for this.
 * They guard demo data at build/test time and model output at run time.
 */

export interface ValidationIssue {
  path: string;
  message: string;
}

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isProvenance = (value: unknown): value is Provenance =>
  value === "demo" || value === "live";

const isHttpsUrl = (value: unknown): boolean => {
  if (!isNonEmptyString(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
};

const isIsoDate = (value: unknown): boolean =>
  isNonEmptyString(value) && !Number.isNaN(Date.parse(value));

function uniqueIds(issues: ValidationIssue[], path: string, items: { id: string }[]) {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) issues.push({ path, message: `Duplicate id "${item.id}".` });
    seen.add(item.id);
  }
}

export function validateSources(sources: Source[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  uniqueIds(issues, "sources", sources);
  sources.forEach((source, index) => {
    const path = `sources[${index}]`;
    if (!isNonEmptyString(source.id)) issues.push({ path, message: "id is required." });
    if (!isNonEmptyString(source.title)) issues.push({ path, message: "title is required." });
    if (!isNonEmptyString(source.publisher)) issues.push({ path, message: "publisher is required." });
    if (!isHttpsUrl(source.url)) issues.push({ path, message: "url must be an https link." });
    if (!isProvenance(source.provenance)) issues.push({ path, message: "provenance must be demo or live." });
    if (!isIsoDate(source.retrievedAt)) issues.push({ path, message: "retrievedAt must be a date." });
    if (source.provenance === "demo" && source.verification !== "unverified_demo") {
      issues.push({ path, message: "demo sources must be marked unverified_demo." });
    }
    if (source.provenance === "demo" && !source.note.toLowerCase().includes("demo")) {
      issues.push({ path, message: "demo sources must state that they are demo data." });
    }
  });
  return issues;
}

export function validateCompanies(companies: Company[], sources: Source[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const sourceIds = new Set(sources.map((source) => source.id));
  uniqueIds(issues, "companies", companies);
  companies.forEach((company, index) => {
    const path = `companies[${index}]`;
    if (!isNonEmptyString(company.ticker)) issues.push({ path, message: "ticker is required." });
    if (company.exchange !== "NSE" && company.exchange !== "BSE") {
      issues.push({ path, message: "exchange must be NSE or BSE." });
    }
    if (!isProvenance(company.provenance)) issues.push({ path, message: "provenance is invalid." });
    if (company.sourceIds.length === 0) issues.push({ path, message: "at least one source is required." });
    company.sourceIds.forEach((id) => {
      if (!sourceIds.has(id)) issues.push({ path, message: `Unknown source id "${id}".` });
    });
  });
  return issues;
}

export function validateClaims(claims: Claim[], sources: Source[], companies: Company[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const sourceIds = new Set(sources.map((source) => source.id));
  uniqueIds(issues, "claims", claims);
  claims.forEach((claim, index) => {
    const path = `claims[${index}]`;
    if (!isNonEmptyString(claim.text)) issues.push({ path, message: "text is required." });
    if (claim.status === "supported" && claim.sourceIds.length === 0) {
      issues.push({ path, message: "a supported claim needs at least one source." });
    }
    if (claim.status === "unsupported" && claim.sourceIds.length > 0) {
      issues.push({ path, message: "an unsupported claim must not cite sources." });
    }
    if (claim.status === "unsupported" && !/no (independent|verifiable)|unverified/i.test(claim.rationale)) {
      issues.push({ path, message: "an unsupported claim must explain the missing evidence." });
    }
    claim.sourceIds.forEach((id) => {
      if (!sourceIds.has(id)) issues.push({ path, message: `Unknown source id "${id}".` });
    });
  });
  if (companies.length === 0) issues.push({ path: "companies", message: "company data is required." });
  return issues;
}

export function validateEvents(events: MarketEvent[], companies: Company[], claims: Claim[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const companyIds = new Set(companies.map((company) => company.id));
  const claimIds = new Set(claims.map((claim) => claim.id));
  uniqueIds(issues, "events", events);
  events.forEach((event, index) => {
    const path = `events[${index}]`;
    if (!companyIds.has(event.companyId)) issues.push({ path, message: `Unknown company "${event.companyId}".` });
    if (!isIsoDate(event.date)) issues.push({ path, message: "date must be a date." });
    if (event.claimIds.length === 0) issues.push({ path, message: "an event needs at least one claim." });
    event.claimIds.forEach((id) => {
      if (!claimIds.has(id)) issues.push({ path, message: `Unknown claim id "${id}".` });
    });
  });
  return issues;
}

/** Guard for model output. Unknown or partial payloads are rejected, not guessed. */
export function validateAnalysisResult(value: unknown): value is AnalysisResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Partial<AnalysisResult>;
  if (!Array.isArray(result.roles) || result.roles.length === 0) return false;
  for (const role of result.roles) {
    if (!role || typeof role !== "object") return false;
    if (typeof role.thesis !== "string" || role.thesis.trim().length === 0) return false;
    if (!Array.isArray(role.keyPoints)) return false;
    if (typeof role.confidence !== "number" || role.confidence < 0 || role.confidence > 1) return false;
  }
  const forecast = result.forecast;
  if (!forecast || typeof forecast !== "object") return false;
  const { probability, horizonDays } = forecast;
  if (typeof probability !== "number" || probability < 0 || probability > 1) return false;
  if (typeof horizonDays !== "number" || horizonDays <= 0) return false;
  if (!Array.isArray(forecast.drivers) || !Array.isArray(forecast.whatWouldChangeView)) return false;
  return true;
}

/** Detailed checks for a Phase 1 research run. Used by tests and by the desk. */
export function researchRunIssues(value: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!value || typeof value !== "object") {
    return [{ path: "run", message: "A research run must be an object." }];
  }
  const run = value as Partial<ResearchRun>;

  if (!isNonEmptyString(run.question)) issues.push({ path: "question", message: "A question is required." });
  if (!isNonEmptyString(run.forecastTarget)) {
    issues.push({ path: "forecastTarget", message: "A forecast target is required." });
  }
  if (!run.attribution || (run.attribution.mode !== "ai_generated" && run.attribution.mode !== "simulated_fallback")) {
    issues.push({ path: "attribution", message: "The attribution mode is invalid." });
  }

  if (!Array.isArray(run.roles) || run.roles.length !== 3) {
    issues.push({ path: "roles", message: "Exactly three role outputs are required." });
  } else {
    const seen = new Set<string>();
    for (const role of run.roles) {
      if (!role || typeof role !== "object") {
        issues.push({ path: "roles", message: "Each role must be an object." });
        continue;
      }
      if (seen.has(role.role)) issues.push({ path: "roles", message: `Duplicate role "${role.role}".` });
      seen.add(role.role);
      if (!isNonEmptyString(role.thesis)) issues.push({ path: `roles.${role.role}`, message: "A thesis is required." });
      if (typeof role.confidence !== "number" || role.confidence < 0 || role.confidence > 1) {
        issues.push({ path: `roles.${role.role}`, message: "Confidence must be between 0 and 1." });
      }
    }
    for (const role of ["bull", "bear", "skeptic"] as const) {
      if (!seen.has(role)) issues.push({ path: "roles", message: `The ${role} role is missing.` });
    }
  }

  const judge = run.judge;
  if (!judge || typeof judge !== "object") {
    issues.push({ path: "judge", message: "A judge verdict is required." });
  } else {
    if (!isNonEmptyString(judge.conclusion)) issues.push({ path: "judge.conclusion", message: "A conclusion is required." });
    if (typeof judge.probability !== "number" || judge.probability < 0 || judge.probability > 1) {
      issues.push({ path: "judge.probability", message: "Probability must be between 0 and 1." });
    }
    if (typeof judge.horizonDays !== "number" || judge.horizonDays <= 0) {
      issues.push({ path: "judge.horizonDays", message: "The horizon must be a positive number of days." });
    }
    if (!["low", "medium", "high"].includes(String(judge.confidence))) {
      issues.push({ path: "judge.confidence", message: "Confidence must be low, medium or high." });
    }
    if (!isNonEmptyString(judge.plainLanguage)) {
      issues.push({ path: "judge.plainLanguage", message: "A plain-language explanation is required." });
    }
  }

  if (!Array.isArray(run.evidence) || !Array.isArray(run.excluded)) {
    issues.push({ path: "evidence", message: "Included and excluded evidence lists are required." });
  } else {
    const all = [...run.evidence, ...run.excluded];
    const ids = new Set<string>();
    for (const item of all) {
      if (ids.has(item.id)) issues.push({ path: "evidence", message: `Duplicate evidence id "${item.id}".` });
      ids.add(item.id);
    }
    for (const item of run.evidence) {
      if (!item.included) issues.push({ path: `evidence.${item.id}`, message: "Included evidence must be marked included." });
      if (item.trustTier === "blocked") {
        issues.push({ path: `evidence.${item.id}`, message: "Blocked evidence cannot be included." });
      }
      if (!isNonEmptyString(item.passage)) {
        issues.push({ path: `evidence.${item.id}`, message: "A passage or excerpt is required." });
      }
      if (!isNonEmptyString(item.claimText)) {
        issues.push({ path: `evidence.${item.id}`, message: "Evidence must link to a claim." });
      }
      if (!isHttpsUrl(item.sourceUrl)) {
        issues.push({ path: `evidence.${item.id}`, message: "Evidence must carry an https source link." });
      }
      if (item.label === "demo" && item.passageKind !== "demo_paraphrase") {
        issues.push({ path: `evidence.${item.id}`, message: "Demo evidence must be marked as a paraphrase." });
      }
    }
  }

  return issues;
}

export function validateResearchRun(value: unknown): value is ResearchRun {
  return researchRunIssues(value).length === 0;
}
