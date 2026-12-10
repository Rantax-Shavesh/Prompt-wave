import { ProviderError } from "../ai/types";
import type { ResearchInput, ResearchRun, ResearchRunRecord, ResearchScope, RunDiff } from "../types/research";
import { demoCompanies } from "../data/demo/companies";
import { demoEvents } from "../data/demo/events";
import { prepareEvidence } from "./evidence";
import { buildRoles, buildVerdict } from "./roles";
import { nimDebateProvider, type DebateProvider } from "./nimDebate";
import { DEMO_ONLY } from "../config";

/**
 * The research pipeline.
 * It always produces a run. A provider failure, a schema error or a guard trip
 * becomes a visible fallback label, never an empty screen and never a crash.
 */

export interface ResearchOptions {
  judgeFeed?: import("../types/research").FeedItem[];
  previousRun?: ResearchRun | null;
  clock?: () => string;
  /** Set to null to force the deterministic engine. */
  provider?: DebateProvider | null;
}

function fnv1a(input: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function scopeFor(companyId: string | null, eventId: string | null): ResearchScope {
  const company = demoCompanies.find((item) => item.id === companyId) ?? null;
  const event = demoEvents.find((item) => item.id === eventId) ?? null;
  return {
    companyId: company?.id ?? null,
    companyName: company?.name ?? "the seeded demo market",
    eventId: event?.id ?? null,
    eventTitle: event?.title ?? null,
  };
}

export function forecastTargetFor(scope: ResearchScope): string {
  return `Is the positive case for ${scope.companyName} stronger than the negative case over the next 90 days?`;
}

export function buildDiff(previous: ResearchRun | null, next: ResearchRun): RunDiff | null {
  if (!previous) return null;

  const before = new Map(previous.evidence.map((item) => [item.id, item]));
  const after = new Map(next.evidence.map((item) => [item.id, item]));

  const added = next.evidence
    .filter((item) => !before.has(item.id))
    .map((item) => ({ id: item.id, claimId: item.claimId, text: item.claimText }));
  const removed = previous.evidence
    .filter((item) => !after.has(item.id))
    .map((item) => ({ id: item.id, claimId: item.claimId, text: item.claimText }));

  const rejectedDocuments = next.guard.blocked.map((item) => ({ title: item.title, reason: item.reason }));
  const probabilityFrom = previous.judge.probability;
  const probabilityTo = next.judge.probability;
  const deltaPoints = Math.round((probabilityTo - probabilityFrom) * 100);
  const conclusionChanged = previous.judge.conclusion !== next.judge.conclusion;

  const includedNow = next.evidence.filter((item) => item.label === "user_unverified").length;
  const refusedNow = next.guard.blocked.length;

  let explanation: string;
  if (deltaPoints === 0 && !conclusionChanged) {
    explanation =
      refusedNow > 0
        ? `No change. ${refusedNow} submitted document(s) were refused, so they carried no weight. The evidence model saw the same usable items as the previous run.`
        : includedNow > 0
          ? "No change. The new item was included, but its weight was too small to move the probability at one decimal place."
          : "No change. The scope and the usable evidence set are the same as the previous run.";
  } else {
    const direction = deltaPoints > 0 ? "up" : "down";
    const reasons: string[] = [];
    if (added.length > 0) reasons.push(`${added.length} new item(s) entered the evidence set`);
    if (removed.length > 0) reasons.push(`${removed.length} item(s) left it`);
    if (refusedNow > 0) reasons.push(`${refusedNow} document(s) were refused and carried no weight`);
    explanation = `The forecast moved ${direction} by ${Math.abs(deltaPoints)} point(s) to ${(probabilityTo * 100).toFixed(0)} percent because ${
      reasons.join(", ") || "the trust filter changed which items could be used"
    }.`;
  }

  return {
    previousRunId: previous.id,
    addedEvidence: added,
    removedEvidence: removed,
    rejectedDocuments,
    probabilityFrom,
    probabilityTo,
    deltaPoints,
    conclusionFrom: previous.judge.conclusion,
    conclusionTo: next.judge.conclusion,
    conclusionChanged,
    explanation,
  };
}

function assertAiRoles(roles: { role: string }[]): void {
  const expected = ["bull", "bear", "skeptic"];
  if (roles.length !== 3 || !expected.every((role) => roles.some((item) => item.role === role))) {
    throw new ProviderError("schema", "The model did not return three distinct role outputs.");
  }
}

function assertAiJudge(judge: { probability: number; horizonDays: number; verdict: string; plainLanguage: string }): void {
  if (!Number.isFinite(judge.probability) || judge.probability < 0 || judge.probability > 1) {
    throw new ProviderError("schema", "The model probability is outside 0 to 1.");
  }
  if (!Number.isFinite(judge.horizonDays) || judge.horizonDays <= 0 || judge.horizonDays > 730) {
    throw new ProviderError("schema", "The model horizon is invalid.");
  }
  if (!judge.plainLanguage || judge.plainLanguage.trim().length === 0) {
    throw new ProviderError("schema", "The model did not give a plain-language explanation.");
  }
}

export async function runResearch(input: ResearchInput, options: ResearchOptions = {}): Promise<ResearchRunRecord> {
  const clock = options.clock ?? (() => new Date().toISOString());
  const prepared = prepareEvidence({
    companyId: input.companyId,
    eventId: input.eventId,
    judgeFeed: options.judgeFeed,
  });
  const scope = scopeFor(input.companyId, input.eventId);
  const forecastTarget = forecastTargetFor(scope);
  const question = input.question.trim() || forecastTarget;

  const baseRoles = buildRoles(prepared, scope);
  const baseJudge = buildVerdict({
    included: prepared.included,
    excluded: prepared.excluded,
    claims: prepared.claims,
    scope,
    question,
    guardBlocked: prepared.guard.blocked.length,
    guardSuspicious: prepared.guard.suspicious.length,
  });

  const attempts: ResearchRunRecord["attempts"] = [];
  let roles = baseRoles;
  let judge = baseJudge;
  let attribution: ResearchRun["attribution"] = {
    mode: "simulated_fallback",
    providerId: "deterministic",
    providerLabel: "Deterministic rules engine",
    model: null,
    fallbackReason: DEMO_ONLY
      ? "This build is a static demo. No AI call was made; the deterministic rules engine produced this run."
      : "The AI provider was not used for this run.",
    roleCalls: 0,
  };

  const provider =
    options.provider === undefined ? (DEMO_ONLY ? null : nimDebateProvider) : options.provider;

  if (provider) {
    try {
      const configured = await provider.isConfigured();
      if (!configured) {
        attempts.push({
          providerId: provider.id,
          label: provider.label,
          ok: false,
          code: "not_configured",
          message: "No AI provider is configured on this server.",
        });
        attribution.fallbackReason = "No AI provider is configured on this server.";
      } else {
        const ai = await provider.debate({
          question,
          scope,
          included: prepared.included,
          quarantined: prepared.guard.blocked.length,
          forecastTarget,
        });
        assertAiRoles(ai.roles);
        assertAiJudge(ai.judge);
        roles = ai.roles;
        judge = {
          ...ai.judge,
          perspectiveWeights:
            ai.judge.perspectiveWeights.length > 0 ? ai.judge.perspectiveWeights : baseJudge.perspectiveWeights,
          whatWouldChangeView:
            ai.judge.whatWouldChangeView.length > 0 ? ai.judge.whatWouldChangeView : baseJudge.whatWouldChangeView,
          drivers: ai.judge.drivers.length > 0 ? ai.judge.drivers : baseJudge.drivers,
        };
        attempts.push({ providerId: provider.id, label: provider.label, ok: true, code: null, message: null });
        attribution = {
          mode: "ai_generated",
          providerId: provider.id,
          providerLabel: provider.label,
          model: ai.model,
          fallbackReason: null,
          roleCalls: ai.calls,
        };
      }
    } catch (error) {
      const code = error instanceof ProviderError ? error.code : "unknown";
      const message = error instanceof Error ? error.message : "Unknown provider failure.";
      attempts.push({ providerId: provider.id, label: provider.label, ok: false, code, message });
      attribution.fallbackReason = message;
    }
  }

  if (attribution.mode !== "ai_generated") {
    attempts.push({
      providerId: "deterministic",
      label: "Deterministic rules engine",
      ok: true,
      code: null,
      message: null,
    });
  }

  const run: ResearchRun = {
    id: `run-${fnv1a(`${question}|${input.companyId ?? "market"}|${input.eventId ?? "all"}|${prepared.all.length}|${clock()}`)}`,
    question,
    forecastTarget,
    scope,
    attribution,
    evidence: prepared.included,
    excluded: prepared.excluded,
    feed: prepared.feed,
    guard: prepared.guard,
    roles,
    judge,
    generatedAt: clock(),
    limitations: [
      prepared.scopeNote,
      attribution.mode === "ai_generated"
        ? `AI generated by ${attribution.providerLabel} in ${attribution.roleCalls} separate calls. The roles are scripted prompts, not independent agents.`
        : "Simulated fallback. A deterministic rules engine produced this analysis. It is not an AI agent.",
      "No live market data, no filing text and no real prices are used. Every demo passage is a paraphrase, not a quotation.",
      "Refused items are listed with a reason and carry zero weight.",
      "Educational research prototype. Not investment advice. No order is placed or routed.",
    ],
    totals: {
      included: prepared.included.length,
      excluded: prepared.excluded.length,
      supportedClaims: prepared.claims.filter((claim) => claim.status === "supported").length,
      unsupportedClaims: prepared.claims.filter((claim) => claim.status === "unsupported").length,
      quarantinedDocuments: prepared.guard.blocked.length,
    },
  };

  return { run, diff: buildDiff(options.previousRun ?? null, run), attempts };
}
