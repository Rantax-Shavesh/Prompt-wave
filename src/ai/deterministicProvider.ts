import { demoClaims } from "../data/demo/claims";
import { demoCompanies } from "../data/demo/companies";
import { demoEvents } from "../data/demo/events";
import { demoSources } from "../data/demo/sources";
import type { AnalysisResult, AnalystRole, AnalystView, Claim } from "../types/domain";
import type { AiProvider, AnalysisRequest, ProviderContext } from "./types";

/**
 * Deterministic fallback engine.
 * Rule based. Same input gives the same output. No network, no model, no cost.
 * It is labelled "simulated" everywhere it appears.
 */

function fnv1a(input: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

const round = (value: number, digits = 2) => Number(value.toFixed(digits));
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function relevantClaims(companyId: string | null): Claim[] {
  if (!companyId) return demoClaims;
  const claimIds = new Set(
    demoEvents.filter((event) => event.companyId === companyId).flatMap((event) => event.claimIds),
  );
  const scoped = demoClaims.filter((claim) => claimIds.has(claim.id));
  return scoped.length > 0 ? scoped : demoClaims;
}

function buildViews(claims: Claim[], question: string): AnalystView[] {
  const supported = claims.filter((claim) => claim.status === "supported");
  const partial = claims.filter((claim) => claim.status === "partially_supported");
  const unsupported = claims.filter((claim) => claim.status === "unsupported");

  const toIds = (items: Claim[]) => items.slice(0, 4).map((claim) => claim.id);

  const views: Record<AnalystRole, AnalystView> = {
    bull: {
      role: "bull",
      thesis: `Rules found ${supported.length} supported and ${partial.length} partial claims behind this question. The strongest available case rests on filed disclosures.`,
      keyPoints: [
        supported[0]
          ? `Supported: ${supported[0].text}`
          : "No fully supported claim exists, so this case is weak by construction.",
        partial[0]
          ? `Partial: ${partial[0].text}`
          : "No partially supported claim adds weight.",
        "All figures in this run come from the seeded demo dataset, not a live feed.",
      ],
      confidence: supported.length >= 2 ? 0.6 : 0.35,
      evidenceIds: toIds([...supported, ...partial]),
    },
    bear: {
      role: "bear",
      thesis: `Rules found ${unsupported.length} unsupported claims. Unverified statements and low-trust notes weaken the case even when a filing exists.`,
      keyPoints: [
        unsupported[0]
          ? `Unsupported: ${unsupported[0].text}`
          : "No unsupported claim was detected in this slice.",
        "A claim with no source cannot carry an argument, whatever its tone.",
        "Demo prices are invented, so no downside figure here is real.",
      ],
      confidence: unsupported.length >= 2 ? 0.55 : 0.3,
      evidenceIds: toIds(unsupported),
    },
    base: {
      role: "base",
      thesis: `The evidence split is ${supported.length} supported, ${partial.length} partial and ${unsupported.length} unsupported. The base case follows the balance of filed evidence.`,
      keyPoints: [
        `Question under review: "${question.trim()}"`,
        `${claims.length} claims were considered in this slice.`,
        "Deterministic engine output. It makes no market prediction.",
      ],
      confidence: claims.length >= 6 ? 0.5 : 0.4,
      evidenceIds: claims.map((claim) => claim.id),
    },
    skeptic: {
      role: "skeptic",
      thesis:
        "Ask what would have to be true for the other views to fail. Demo labels, stale retrieval dates and missing filings are enough to lower confidence.",
      keyPoints: [
        "Every source is labelled unverified demo data with no filing text attached.",
        "No claim has been checked against a primary document in this build.",
        "A confident answer here would be overconfidence, not evidence.",
      ],
      confidence: 0.45,
      evidenceIds: [],
    },
  };

  return [views.bull, views.bear, views.base, views.skeptic];
}

function buildForecast(claims: Claim[]) {
  const supported = claims.filter((claim) => claim.status === "supported").length;
  const partial = claims.filter((claim) => claim.status === "partially_supported").length;
  const unsupported = claims.filter((claim) => claim.status === "unsupported").length;

  const raw = 0.45 + supported * 0.07 + partial * 0.02 - unsupported * 0.08;
  const probability = round(clamp(raw, 0.05, 0.95));
  const confidence: "low" | "medium" | "high" =
    claims.length >= 8 && unsupported === 0 ? "medium" : "low";

  return {
    probability,
    confidence,
    horizonDays: 90,
    baseRate: null,
    drivers: [
      `${supported} supported claims raise the estimate.`,
      `${unsupported} unsupported claims lower it.`,
      "The estimate is a teaching example with demo data, not a market forecast.",
    ],
    whatWouldChangeView: [
      "A primary filing that confirms or contradicts the open claims.",
      "A live price series with a documented retrieval time.",
      "A stated base rate for this kind of event.",
    ],
  } satisfies AnalysisResult["forecast"];
}

export const deterministicProvider: AiProvider = {
  id: "deterministic",
  label: "Deterministic rules engine",
  mode: "simulated",
  isConfigured: async () => true,
  analyze: async (request: AnalysisRequest, context: ProviderContext): Promise<AnalysisResult> => {
    const question = request.question.trim();
    if (question.length === 0) {
      throw new Error("A question is required.");
    }

    const claims = relevantClaims(request.companyId);
    const company = context.companies.find((item) => item.id === request.companyId) ?? null;
    const roles = buildViews(claims, question);
    const seed = `${question}|${request.companyId ?? "market"}|${demoSources.length}|${claims.length}`;

    return {
      id: `sim-${fnv1a(seed)}`,
      question,
      companyId: request.companyId,
      attribution: {
        mode: "simulated_fallback",
        providerId: "deterministic",
        providerLabel: "Deterministic rules engine",
        model: null,
        fallbackReason: null,
      },
      roles,
      forecast: buildForecast(claims),
      evidenceIds: claims.map((claim) => claim.id),
      generatedAt: context.clock(),
      limitations: [
        company
          ? `Scope limited to demo events for ${company.name}.`
          : "Scope covers the whole seeded demo dataset.",
        "Simulated output. A rules engine, not a language model, produced this analysis.",
        "No live market data, no filing text and no real prices are used.",
        "Educational research prototype. Not investment advice. No orders are placed.",
      ],
    };
  },
};

/** Company list helper for the deterministic engine. */
export const demoCompanyList = demoCompanies;
