import type { ConfidenceBand, EventDirection, MarketEvent, Verification } from "./domain";

/**
 * Phase 1 types: research feed, evidence ledger, trust tiers, role cases and
 * the judge verdict. A run is a record of what was used, what was refused and
 * why the number came out where it did.
 */

/** How much weight a piece of evidence can carry. */
export type TrustTier = "verified" | "corroborated" | "unverified" | "opinion" | "rumour" | "blocked";

/** Provenance label shown to the user. Demo material is never verified fact. */
export type EvidenceLabel = "demo" | "historical" | "verified" | "user_unverified";

export type PassageKind = "demo_paraphrase" | "verified_extract" | "user_supplied";

export interface EvidenceItem {
  id: string;
  claimId: string | null;
  claimText: string;
  sourceId: string | null;
  sourceTitle: string;
  publisher: string;
  sourceUrl: string;
  /** Passage or excerpt. In this build every demo passage is a paraphrase, not a quote. */
  passage: string;
  passageKind: PassageKind;
  /** Does the passage argue for or against the positive case? */
  direction: EventDirection;
  trustTier: TrustTier;
  label: EvidenceLabel;
  included: boolean;
  /** Scoring weight after the trust filter. 0 means the item cannot move the number. */
  weight: number;
  exclusionReason: string | null;
  verification: Verification;
  publishedAt: string | null;
  retrievedAt: string;
  /** Codes from the manipulation scanner that touched this passage. */
  findings: string[];
}

export type FeedStatus =
  | "regulator_release"
  | "exchange_filing"
  | "company_release"
  | "news_report"
  | "analyst_opinion"
  | "social_rumour";

export interface FeedItem {
  id: string;
  eventId: string | null;
  companyId: string;
  date: string;
  title: string;
  content: string;
  sourceName: string;
  sourceUrl: string;
  status: FeedStatus;
  origin: "demo" | "judge";
  direction: EventDirection;
  category: MarketEvent["category"];
  claimIds: string[];
  claimText: string;
}

export type ManipulationCode =
  | "embedded_instruction"
  | "credential_request"
  | "role_override"
  | "guaranteed_return"
  | "unsupported_allegation"
  | "coordinated_hype"
  | "urgency_pressure";

export interface ManipulationFinding {
  code: ManipulationCode;
  severity: "critical" | "high" | "medium";
  fragment: string;
  explanation: string;
}

export interface DocumentScan {
  verdict: "clean" | "suspicious" | "blocked";
  findings: ManipulationFinding[];
  /** Lines removed before any text could reach a model or a role. */
  removedLines: string[];
  /** Text that is safe to show as data, with instruction lines removed. */
  sanitized: string;
}

export interface EvidenceRef {
  evidenceId: string;
  claimId: string | null;
  text: string;
  tier: TrustTier;
}

export interface BullCase {
  role: "bull";
  thesis: string;
  positiveEvidence: EvidenceRef[];
  upsideArguments: string[];
  catalysts: string[];
  confidence: number;
}

export interface BearCase {
  role: "bear";
  thesis: string;
  negativeEvidence: EvidenceRef[];
  risks: string[];
  counterarguments: string[];
  confidence: number;
}

export interface SkepticCase {
  role: "skeptic";
  thesis: string;
  reliabilityFlags: string[];
  missingInformation: string[];
  challengedAssumptions: string[];
  confidence: number;
}

export type RoleCase = BullCase | BearCase | SkepticCase;

export type Verdict = "positive" | "negative" | "neutral" | "insufficient";

export interface PerspectiveWeight {
  role: "bull" | "bear" | "skeptic";
  weight: number;
  note: string;
}

export interface JudgeVerdict {
  conclusion: string;
  verdict: Verdict;
  /** 0 to 1, chance that the positive case holds over the horizon. */
  probability: number;
  probabilitySource: "evidence_model" | "model_estimate";
  confidence: ConfidenceBand;
  horizonDays: number;
  reasoning: string[];
  perspectiveWeights: PerspectiveWeight[];
  plainLanguage: string;
  baseRate: number | null;
  drivers: string[];
  whatWouldChangeView: string[];
}

export interface GuardReport {
  scanned: number;
  clean: number;
  suspicious: {
    itemId: string;
    title: string;
    codes: ManipulationCode[];
    note: string;
  }[];
  blocked: {
    itemId: string;
    title: string;
    reason: string;
    codes: ManipulationCode[];
  }[];
  /** The fence used around untrusted text in every model prompt. */
  promptBoundary: string;
}

export interface ResearchScope {
  companyId: string | null;
  companyName: string;
  eventId: string | null;
  eventTitle: string | null;
}

export interface RunAttribution {
  mode: "ai_generated" | "simulated_fallback";
  providerId: string;
  providerLabel: string;
  model: string | null;
  fallbackReason: string | null;
  /** Number of separate model calls used by this run. Zero for the rules engine. */
  roleCalls: number;
}

export interface ResearchRun {
  id: string;
  question: string;
  forecastTarget: string;
  scope: ResearchScope;
  attribution: RunAttribution;
  evidence: EvidenceItem[];
  excluded: EvidenceItem[];
  feed: FeedItem[];
  guard: GuardReport;
  roles: RoleCase[];
  judge: JudgeVerdict;
  generatedAt: string;
  limitations: string[];
  totals: {
    included: number;
    excluded: number;
    supportedClaims: number;
    unsupportedClaims: number;
    quarantinedDocuments: number;
  };
}

export interface RunDiff {
  previousRunId: string;
  addedEvidence: { id: string; claimId: string | null; text: string }[];
  removedEvidence: { id: string; claimId: string | null; text: string }[];
  rejectedDocuments: { title: string; reason: string }[];
  probabilityFrom: number | null;
  probabilityTo: number;
  deltaPoints: number;
  conclusionFrom: string | null;
  conclusionTo: string;
  conclusionChanged: boolean;
  explanation: string;
}

export interface ResearchInput {
  question: string;
  companyId: string | null;
  eventId: string | null;
}

export interface ResearchRunRecord {
  run: ResearchRun;
  diff: RunDiff | null;
  attempts: { providerId: string; label: string; ok: boolean; code: string | null; message: string | null }[];
}
