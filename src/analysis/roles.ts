import type { Claim, EventDirection } from "../types/domain";
import type {
  BearCase,
  BullCase,
  EvidenceItem,
  EvidenceRef,
  JudgeVerdict,
  PerspectiveWeight,
  ResearchScope,
  RoleCase,
  SkepticCase,
  TrustTier,
  Verdict,
} from "../types/research";
import type { PreparedEvidence } from "./evidence";

/**
 * Deterministic role engine.
 *
 * Each role has its own responsibility and its own output shape:
 *   Bull    — positive evidence, upside arguments, catalysts.
 *   Bear    — negative evidence, risks, counterarguments.
 *   Skeptic — source reliability, missing information, challenged assumptions.
 *   Judge   — weighs the three, then sets verdict, probability and horizon.
 *
 * The three roles do not share text. The judge reads their scores, not their prose.
 */

const sign = (direction: EventDirection): number =>
  direction === "positive" ? 1 : direction === "negative" ? -1 : 0;

const round2 = (value: number): number => Math.round(value * 100) / 100;

function ref(item: EvidenceItem): EvidenceRef {
  return {
    evidenceId: item.id,
    claimId: item.claimId,
    text: `${item.claimText} — ${item.publisher}`,
    tier: item.trustTier,
  };
}

function uniqueClaims(items: EvidenceItem[]): { claimId: string | null; text: string }[] {
  const seen = new Set<string | null>();
  const out: { claimId: string | null; text: string }[] = [];
  for (const item of items) {
    if (seen.has(item.claimId)) continue;
    seen.add(item.claimId);
    out.push({ claimId: item.claimId, text: item.claimText });
  }
  return out;
}

export function buildBull(
  included: EvidenceItem[],
  excluded: EvidenceItem[],
  claims: Claim[],
  scope: ResearchScope,
): BullCase {
  const positive = included.filter((item) => item.direction === "positive");
  const neutral = included.filter((item) => item.direction === "neutral");
  const corroborated = positive.filter((item) => item.trustTier === "corroborated");
  const supported = claims.filter((claim) => claim.status === "supported");

  const upsideArguments: string[] = [];
  for (const claim of uniqueClaims(positive).slice(0, 3)) {
    upsideArguments.push(
      `"${claim.text}" is the part of the case with a paper trail. Included items behind it: ${
        positive.filter((item) => item.claimId === claim.claimId).length
      }.`,
    );
  }
  if (corroborated.length > 0) {
    upsideArguments.push(
      "Two independent exchange lists carry the same disclosure, so the event itself is hard to deny, even though its size is not checked.",
    );
  }
  if (neutral.length > 0) {
    upsideArguments.push(
      "The neutral disclosure (auditor change) is housekeeping on the record. Read it as low risk, not as a reason to buy.",
    );
  }
  if (upsideArguments.length === 0) {
    upsideArguments.push("No included item argues for the positive case, so there is no bull argument to make.");
  }

  const catalysts = [
    scope.eventTitle ? `The event under review: ${scope.eventTitle}.` : "A dated company event that adds new filed evidence.",
    "A primary filing that turns the partial revenue claim into a checked figure.",
    "A second source on the sector demand claim, which is opinion only today.",
  ];

  const confidence = Math.min(0.9, round2(0.25 + positive.length * 0.08 + corroborated.length * 0.05));

  return {
    role: "bull",
    thesis: `Bull case: ${positive.length} included items support ${scope.companyName}. ${corroborated.length} of them are corroborated by two exchange lists. ${excluded.length} item(s) were refused and are not counted here.`,
    positiveEvidence: [...positive, ...neutral].slice(0, 6).map(ref),
    upsideArguments: upsideArguments.slice(0, 4),
    catalysts,
    confidence,
  };
}

export function buildBear(included: EvidenceItem[], excluded: EvidenceItem[], claims: Claim[]): BearCase {
  const negative = included.filter((item) => item.direction === "negative");
  const unsupported = claims.filter((claim) => claim.status === "unsupported");
  const partial = claims.filter((claim) => claim.status === "partially_supported");

  const risks: string[] = [];
  for (const item of excluded.slice(0, 4)) {
    risks.push(`${item.sourceTitle}: ${item.exclusionReason ?? "Refused by the trust filter."}`);
  }
  if (unsupported.length > 0) {
    risks.push(
      `${unsupported.length} claim(s) in scope have no source at all. They include "${unsupported[0]!.text}". A claim like this is not a fact and adds no downside either.`,
    );
  }
  if (risks.length === 0) {
    risks.push("No refused item and no unsourced claim was found in this scope. The downside rests on quality, not on hidden material.");
  }

  const counterarguments: string[] = [
    "A capex approval is not a return. Depreciation and interest arrive before any benefit.",
    "Two exchange lists prove that a disclosure exists. They do not prove its size, its funding or its timing.",
  ];
  if (partial.length > 0) {
    counterarguments.push(
      `The claim "${partial[0]!.text}" is only partly supported, so it can show direction but cannot carry a number.`,
    );
  }
  if (negative.length === 0) {
    counterarguments.push("The opposing side has no included negative item. That is a gap in the dataset, not a clean bill of health.");
  }

  return {
    role: "bear",
    thesis: `Bear case: ${negative.length} included items argue against ${included.length > 0 ? "the positive case" : "an empty evidence set"}. ${excluded.length} item(s) were refused, and refused material is a risk, never a fact.`,
    negativeEvidence: negative.slice(0, 6).map(ref),
    risks,
    counterarguments: counterarguments.slice(0, 4),
    confidence: Math.min(0.85, round2(0.25 + negative.length * 0.09 + excluded.length * 0.03)),
  };
}

export function buildSkeptic(
  included: EvidenceItem[],
  excluded: EvidenceItem[],
  claims: Claim[],
  guardBlocked: number,
): SkepticCase {
  const demoOnly = included.every((item) => item.label === "demo");
  const opin = included.filter((item) => item.trustTier === "opinion").length;
  const unsupported = claims.filter((claim) => claim.status === "unsupported");

  const reliabilityFlags = [
    demoOnly
      ? "Every included item is demo material. No passage is a quotation and no source is verified."
      : "Some included items come from a judge submission. A link is not a check, and no document was retrieved.",
    `${included.length} item(s) were included and ${excluded.length} refused. The included set is smaller than the feed that produced it.`,
  ];
  if (opin > 0) reliabilityFlags.push(`${opin} included item(s) are opinion with opinion weight. They cannot be counted as evidence.`);
  if (guardBlocked > 0) reliabilityFlags.push(`${guardBlocked} document(s) carried instruction-like text and were quarantined.`);

  const missingInformation: string[] = [];
  if (unsupported.length > 0) {
    missingInformation.push(`A primary source for: "${unsupported[0]!.text}"`);
  }
  missingInformation.push("The audited figures behind the revenue direction. This build stores direction only.");
  missingInformation.push("The filing date and order reference for the regulator item. Neither is in the dataset.");
  missingInformation.push("A base rate for this event class, so the 50 percent anchor remains a placeholder.");

  const challengedAssumptions = [
    "That a 90-day horizon is long enough for a capex plan to show any effect.",
    "That the demo price level stands in for a market reaction. It does not: no live price is attached.",
    "That separate roles mean separate judgement. All roles read one evidence set, and on the AI path one model writes them.",
  ];

  return {
    role: "skeptic",
    thesis:
      "Skeptic: the question is not whether the story is attractive, but whether the evidence can carry it. On this set it cannot carry a confident answer.",
    reliabilityFlags,
    missingInformation: missingInformation.slice(0, 4),
    challengedAssumptions,
    confidence: Math.min(0.75, round2(0.3 + excluded.length * 0.04 + (demoOnly ? 0.05 : 0))),
  };
}

export function buildRoles(prepared: PreparedEvidence, scope: ResearchScope): RoleCase[] {
  return [
    buildBull(prepared.included, prepared.excluded, prepared.claims, scope),
    buildBear(prepared.included, prepared.excluded, prepared.claims),
    buildSkeptic(
      prepared.included,
      prepared.excluded,
      prepared.claims,
      prepared.guard.blocked.length,
    ),
  ];
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export interface JudgeInput {
  included: EvidenceItem[];
  excluded: EvidenceItem[];
  claims: Claim[];
  scope: ResearchScope;
  question: string;
  guardBlocked: number;
  guardSuspicious: number;
}

function weightsFor(included: EvidenceItem[], flags: number): PerspectiveWeight[] {
  const positive = included.reduce((sum, item) => sum + (item.direction === "positive" ? item.weight : 0), 0);
  const negative = included.reduce((sum, item) => sum + (item.direction === "negative" ? item.weight : 0), 0);
  const skeptic = 0.15 + Math.min(0.15, flags * 0.03);
  const total = positive + negative + skeptic || 1;

  return [
    {
      role: "bull",
      weight: round2(positive / total),
      note: `Carries ${round2(positive)} weight from included positive items.`,
    },
    {
      role: "bear",
      weight: round2(negative / total),
      note: `Carries ${round2(negative)} weight from included negative items and refused material.`,
    },
    {
      role: "skeptic",
      weight: round2(skeptic / total),
      note: `Fixed source-quality share, raised by ${flags} reliability flag(s).`,
    },
  ];
}

export function buildVerdict(input: JudgeInput): JudgeVerdict {
  const { included, excluded, claims, scope, question } = input;

  const demoRaw = included
    .filter((item) => item.label !== "user_unverified")
    .reduce((sum, item) => sum + item.weight * sign(item.direction), 0);
  const judgeRaw = included
    .filter((item) => item.label === "user_unverified")
    .reduce((sum, item) => sum + item.weight * sign(item.direction), 0);

  const probability = round2(clamp(0.5 + 0.06 * demoRaw + 0.12 * judgeRaw, 0.05, 0.95));
  const unsupported = claims.filter((claim) => claim.status === "unsupported");
  const conflicts = excluded.filter((item) => item.direction === "negative" && item.findings.length === 0);

  const verified = included.some((item) => item.trustTier === "verified");
  const confidence: JudgeVerdict["confidence"] =
    verified && included.length >= 6
      ? "high"
      : included.length >= 5 && conflicts.length <= 1 && input.guardSuspicious === 0
        ? "medium"
        : "low";

  const verdict: Verdict =
    included.length === 0
      ? "insufficient"
      : probability >= 0.55
        ? "positive"
        : probability <= 0.45
          ? "negative"
          : "neutral";

  const conclusion =
    verdict === "positive"
      ? "Positive, but not confirmed"
      : verdict === "negative"
        ? "Negative, and still unconfirmed"
        : verdict === "neutral"
          ? "Contested. The evidence does not settle it"
          : "Not enough evidence to answer";

  const reasoning = [
    `Bull view: ${included.filter((item) => item.direction === "positive").length} included item(s) support the case, worth ${round2(
      included.reduce((sum, item) => sum + (item.direction === "positive" ? item.weight : 0), 0),
    )} weight.`,
    `Bear view: ${included.filter((item) => item.direction === "negative").length} included item(s) oppose it, worth ${round2(
      included.reduce((sum, item) => sum + (item.direction === "negative" ? item.weight : 0), 0),
    )} weight. ${excluded.length} item(s) were refused and cannot add weight either way.`,
    `Skeptic view: the source set is ${included.some((item) => item.trustTier === "verified") ? "partly verified" : "not verified"}. ${input.guardBlocked} document(s) were quarantined and ${input.guardSuspicious} flagged as suspicious.`,
    `Score: 0.50 anchor + 0.06 × ${round2(demoRaw)} from the dataset + 0.12 × ${round2(judgeRaw)} from judge-submitted items = ${(probability * 100).toFixed(0)} percent.`,
    `Verdict: ${verdict}. Horizon ${90} days. This is a teaching estimate, not a promise.`,
  ];

  const plainLanguage =
    `In plain terms: the desk read ${included.length} usable pieces of evidence about ${scope.companyName}. ` +
    `${included.filter((item) => item.direction === "positive").length} helped the positive case and ${included.filter((item) => item.direction === "negative").length} worked against it. ` +
    `${excluded.length} item(s) were left out, mostly because they had no reliable source. ` +
    `That gives a ${(probability * 100).toFixed(0)} percent chance that the positive case holds over 90 days, with ${confidence} confidence. ` +
    `The confidence is ${confidence} because most evidence is demo material and no document was checked. ` +
    `This is an educational example, not investment advice.`;

  const drivers = [
    `${included.filter((item) => item.trustTier === "corroborated").length} corroborated item(s) carry full weight.`,
    `${included.filter((item) => item.trustTier === "opinion").length} opinion item(s) carry one quarter weight.`,
    `${excluded.length} refused item(s) carry zero weight. Refusal protects the number, but it also removes information.`,
    `The 0.50 anchor is a placeholder. No base rate was supplied for this event class.`,
  ];

  return {
    conclusion,
    verdict,
    probability,
    probabilitySource: "evidence_model",
    confidence,
    horizonDays: 90,
    reasoning,
    perspectiveWeights: weightsFor(included, input.guardSuspicious),
    plainLanguage,
    baseRate: null,
    drivers,
    whatWouldChangeView: [
      "A primary filing that confirms or contradicts the revenue claim.",
      "A named regulator order for the inspection claim, with an order number.",
      "A live price series with a stored retrieval time, which this build does not have.",
      `A checked version of the question "${question.trim()}" that turns it into a measurable outcome.`,
    ],
  };
}

export function buildJudge(input: JudgeInput): JudgeVerdict {
  return buildVerdict(input);
}
