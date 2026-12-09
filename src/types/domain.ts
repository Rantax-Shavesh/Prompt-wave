/**
 * Shared domain types for SENTINEL.
 * Every fact in the system must carry provenance. "demo" means seeded sample data,
 * never a live market feed.
 */

export type Provenance = "demo" | "live";

export type SourceKind =
  | "filing"
  | "exchange"
  | "regulator"
  | "news"
  | "research"
  | "government"
  | "other";

/** How well a source has been checked. Demo data is never verified. */
export type Verification = "unverified_demo" | "verified";

export interface Source {
  id: string;
  title: string;
  publisher: string;
  /** Link to the publisher. In demo data this is a stable landing page, not a citation. */
  url: string;
  kind: SourceKind;
  publishedAt: string | null;
  retrievedAt: string;
  provenance: Provenance;
  verification: Verification;
  /** Short, human readable note about what this source can and cannot support. */
  note: string;
}

export type ClaimStatus = "supported" | "partially_supported" | "unsupported";

export interface Claim {
  id: string;
  text: string;
  status: ClaimStatus;
  sourceIds: string[];
  /** Why the checker reached this status. Shown in the Evidence Desk. */
  rationale: string;
}

export type Exchange = "NSE" | "BSE";

export interface Company {
  id: string;
  name: string;
  ticker: string;
  exchange: Exchange;
  sector: string;
  summary: string;
  provenance: Provenance;
  sourceIds: string[];
}

export type EventDirection = "positive" | "negative" | "neutral" | "unclear";

export interface MarketEvent {
  id: string;
  companyId: string;
  date: string;
  title: string;
  category: "results" | "regulatory" | "management" | "capital" | "sector" | "macro";
  summary: string;
  direction: EventDirection;
  claimIds: string[];
  sourceIds: string[];
  provenance: Provenance;
}

export type AnalystRole = "bull" | "bear" | "base" | "skeptic";

export interface AnalystView {
  role: AnalystRole;
  thesis: string;
  keyPoints: string[];
  /** 0 to 1. Self reported strength of this view, not a market probability. */
  confidence: number;
  evidenceIds: string[];
}

export type ConfidenceBand = "low" | "medium" | "high";

export interface ProbabilityForecast {
  /** 0 to 1, the chance that the stated outcome happens before the horizon. */
  probability: number;
  confidence: ConfidenceBand;
  horizonDays: number;
  /** Reference class value used as a starting point. */
  baseRate: number | null;
  drivers: string[];
  whatWouldChangeView: string[];
}

/** How an analysis was produced. Shown as a label on every result. */
export type AnalysisMode = "ai_generated" | "simulated_fallback";

export interface AnalysisAttribution {
  mode: AnalysisMode;
  providerId: string;
  providerLabel: string;
  model: string | null;
  /** Reason the fallback ran, when mode is simulated_fallback. */
  fallbackReason: string | null;
}

export interface AnalysisResult {
  id: string;
  question: string;
  companyId: string | null;
  attribution: AnalysisAttribution;
  roles: AnalystView[];
  forecast: ProbabilityForecast;
  evidenceIds: string[];
  generatedAt: string;
  limitations: string[];
}

export interface TokenUsage {
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
}

export interface PortfolioLimits {
  maxSinglePositionPct: number;
  maxSectorPct: number;
  maxGrossExposurePct: number;
  minCashPct: number;
}

export interface Position {
  id: string;
  companyId: string;
  quantity: number;
  averageCost: number;
  lastPrice: number;
  provenance: Provenance;
}

export interface Portfolio {
  id: string;
  name: string;
  cash: number;
  positions: Position[];
  limits: PortfolioLimits;
  provenance: Provenance;
}

export type RiskSeverity = "breach" | "warning" | "ok";

export interface RiskCheck {
  id: string;
  label: string;
  severity: RiskSeverity;
  observedPct: number;
  limitPct: number;
  detail: string;
}

export interface RiskReport {
  checks: RiskCheck[];
  grossExposurePct: number;
  cashPct: number;
  totalValue: number;
}
