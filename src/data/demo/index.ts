import type { Claim, Company, MarketEvent, Source } from "../../types/domain";
import { demoClaims } from "./claims";
import { demoCompanies } from "./companies";
import { demoEvents } from "./events";
import { demoPortfolio } from "./portfolio";
import { demoSources } from "./sources";
import { validateClaims, validateCompanies, validateEvents, validateSources } from "../../types/validate";

export interface DemoTaxonomy {
  claims: Claim[];
  companies: Company[];
  events: MarketEvent[];
  sources: Source[];
  portfolio: typeof demoPortfolio;
}

export const demoData: DemoTaxonomy = {
  claims: demoClaims,
  companies: demoCompanies,
  events: demoEvents,
  sources: demoSources,
  portfolio: demoPortfolio,
};

export const demoDatasetMeta = {
  version: "0.1.0-phase0",
  label: "Seeded demo dataset",
  provenance: "demo" as const,
  generatedAt: "2026-12-09",
  note: "All companies, prices, events and excerpts are teaching examples. No live market data is used and no filing is quoted.",
};

/** Runs the schema checks once, so the UI can show data health instead of failing silently. */
export function inspectDemoDataset() {
  const issues = [
    ...validateSources(demoData.sources),
    ...validateCompanies(demoData.companies, demoData.sources),
    ...validateClaims(demoData.claims, demoData.sources, demoData.companies),
    ...validateEvents(demoData.events, demoData.companies, demoData.claims),
  ];
  return {
    ok: issues.length === 0,
    issueCount: issues.length,
    issues,
    counts: {
      sources: demoData.sources.length,
      companies: demoData.companies.length,
      claims: demoData.claims.length,
      events: demoData.events.length,
      positions: demoData.portfolio.positions.length,
    },
    supportedClaims: demoData.claims.filter((claim) => claim.status === "supported").length,
    unsupportedClaims: demoData.claims.filter((claim) => claim.status === "unsupported").length,
  };
}
