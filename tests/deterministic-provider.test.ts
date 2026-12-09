import { describe, expect, it } from "vitest";
import { deterministicProvider } from "../src/ai/deterministicProvider";
import { demoCompanies } from "../src/data/demo/companies";

const clock = () => "2026-12-09T00:00:00.000Z";
const context = { companies: demoCompanies, clock };

describe("deterministic fallback provider", () => {
  it("labels its output as simulated", async () => {
    const result = await deterministicProvider.analyze({ question: "Is the demo case strong?", companyId: null }, context);
    expect(result.attribution.mode).toBe("simulated_fallback");
    expect(result.attribution.providerId).toBe("deterministic");
    expect(result.attribution.model).toBeNull();
  });

  it("returns four role views with usable confidences", async () => {
    const result = await deterministicProvider.analyze({ question: "Explain the evidence split.", companyId: null }, context);
    expect(result.roles.map((role) => role.role)).toEqual(["bull", "bear", "base", "skeptic"]);
    for (const role of result.roles) {
      expect(role.confidence).toBeGreaterThanOrEqual(0);
      expect(role.confidence).toBeLessThanOrEqual(1);
      expect(role.thesis.length).toBeGreaterThan(0);
    }
  });

  it("gives the same answer for the same question", async () => {
    const first = await deterministicProvider.analyze({ question: "Same question.", companyId: "co-demo-energy" }, context);
    const second = await deterministicProvider.analyze({ question: "Same question.", companyId: "co-demo-energy" }, context);
    expect(first.id).toBe(second.id);
    expect(first.forecast).toEqual(second.forecast);
    expect(first.roles).toEqual(second.roles);
  });

  it("keeps the probability inside 0 to 1", async () => {
    const result = await deterministicProvider.analyze({ question: "Range check.", companyId: null }, context);
    expect(result.forecast.probability).toBeGreaterThanOrEqual(0);
    expect(result.forecast.probability).toBeLessThanOrEqual(1);
    expect(result.forecast.horizonDays).toBeGreaterThan(0);
  });

  it("scopes evidence to the selected company", async () => {
    const scoped = await deterministicProvider.analyze({ question: "Scoped.", companyId: "co-demo-auto" }, context);
    expect(scoped.evidenceIds).toContain("clm-006");
    expect(scoped.evidenceIds.length).toBeLessThan(8);
  });

  it("states that it is not investment advice", async () => {
    const result = await deterministicProvider.analyze({ question: "Limits?", companyId: null }, context);
    expect(result.limitations.join(" ").toLowerCase()).toContain("not investment advice");
  });
});
