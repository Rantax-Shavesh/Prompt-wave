import type { Claim, Source, Verification } from "../types/domain";
import type { FeedStatus, TrustTier } from "../types/research";
import { checkSourceUrl } from "./manipulation";

/**
 * Trust policy.
 *
 * A tier is a statement about how much weight an item can carry, not about
 * whether the publisher is honest. Demo material is always labelled demo and
 * can never reach the "verified" tier, because no document was read for it.
 */

const PRIMARY_KINDS = new Set(["filing", "exchange", "regulator", "government"]);

const TIER_WEIGHT: Record<TrustTier, number> = {
  verified: 1,
  corroborated: 1,
  unverified: 0.5,
  opinion: 0.25,
  rumour: 0,
  blocked: 0,
};

export const weightForTier = (tier: TrustTier): number => TIER_WEIGHT[tier];

export interface TierDecision {
  tier: TrustTier;
  included: boolean;
  weight: number;
  reason: string | null;
}

export interface TierInput {
  claimStatus: Claim["status"];
  source: Source;
  /** Count of independent publishers behind the same claim. */
  distinctSources: number;
  findings: string[];
  /** Blocked by the manipulation scanner. */
  blocked: boolean;
}

export function classifyEvidence(input: TierInput): TierDecision {
  const { claimStatus, source, distinctSources, findings, blocked } = input;

  if (blocked) {
    return {
      tier: "blocked",
      included: false,
      weight: 0,
      reason: `Excluded by the manipulation guard (${findings.join(", ") || "unsafe content"}).`,
    };
  }

  if (claimStatus === "unsupported") {
    return {
      tier: "rumour",
      included: false,
      weight: 0,
      reason: "The claim cites no primary source. SENTINEL will not count it as fact.",
    };
  }

  // A live, verified source is the only path to the verified tier.
  if (source.provenance === "live" && source.verification === "verified") {
    return { tier: "verified", included: true, weight: 1, reason: null };
  }

  if (source.kind === "news") {
    return {
      tier: "rumour",
      included: false,
      weight: 0,
      reason: "A single news item is a rumour here. It needs a primary filing before it can count.",
    };
  }

  if (source.kind === "research") {
    return {
      tier: "opinion",
      included: true,
      weight: TIER_WEIGHT.opinion,
      reason: "Opinion, included at reduced weight. It is never presented as a fact.",
    };
  }

  if (claimStatus === "supported" && distinctSources >= 2 && PRIMARY_KINDS.has(source.kind)) {
    return {
      tier: "corroborated",
      included: true,
      weight: TIER_WEIGHT.corroborated,
      reason: null,
    };
  }

  return {
    tier: "unverified",
    included: true,
    weight: TIER_WEIGHT.unverified,
    reason: "One source listed, no document read. Included at half weight.",
  };
}

export interface FeedDecision {
  tier: TrustTier;
  included: boolean;
  weight: number;
  reason: string;
  knownPublisher: string | null;
  host: string | null;
  validUrl: boolean;
}

/**
 * A judge-submitted item is never trusted on arrival.
 * A recognised exchange or regulator domain raises its weight, but it still
 * stays unverified: SENTINEL did not retrieve or read the document.
 */
export function classifyFeedItem(status: FeedStatus, url: string): FeedDecision {
  const check = checkSourceUrl(url);
  const base = (): Pick<FeedDecision, "knownPublisher" | "host" | "validUrl"> => ({
    knownPublisher: check.knownPublisher,
    host: check.host,
    validUrl: check.ok,
  });

  if (!check.ok) {
    return {
      tier: "unverified",
      included: false,
      weight: 0,
      reason: `The link could not be used. ${check.note}`,
      ...base(),
    };
  }

  if (status === "social_rumour") {
    return {
      tier: "rumour",
      included: false,
      weight: 0,
      reason: "A social post is a rumour. It is recorded and refused, never counted as fact.",
      ...base(),
    };
  }

  if (status === "analyst_opinion") {
    return {
      tier: "opinion",
      included: true,
      weight: 0.25,
      reason: "Analyst opinion. Included at low weight and never presented as a fact.",
      ...base(),
    };
  }

  const primary = status === "regulator_release" || status === "exchange_filing" || status === "company_release";
  const trustedDomain =
    (status === "regulator_release" && check.publisherKind === "regulator") ||
    (status === "exchange_filing" && check.publisherKind === "exchange");

  if (primary && trustedDomain) {
    return {
      tier: "unverified",
      included: true,
      weight: status === "regulator_release" ? 0.9 : 0.8,
      reason: `${check.note} It is included at reduced weight and is still unverified.`,
      ...base(),
    };
  }

  if (status === "news_report") {
    return {
      tier: "unverified",
      included: true,
      weight: 0.3,
      reason: "News report submitted by the judge. Included at low weight, unverified.",
      ...base(),
    };
  }

  return {
    tier: "unverified",
    included: true,
    weight: 0.4,
    reason: "Declared as a primary source, but the domain does not match the claim. Reduced weight, unverified.",
    ...base(),
  };
}

export const tierLabel: Record<TrustTier, string> = {
  verified: "Verified",
  corroborated: "Corroborated",
  unverified: "Unverified",
  opinion: "Opinion",
  rumour: "Rumour",
  blocked: "Blocked",
};

export function verificationLabel(verification: Verification): string {
  return verification === "verified" ? "Verified source" : "Unverified demo";
}
