import { describe, expect, it } from "vitest";
import { demoData, inspectDemoDataset } from "../src/data/demo";
import {
  validateClaims,
  validateCompanies,
  validateEvents,
  validateSources,
} from "../src/types/validate";

describe("seeded demo dataset", () => {
  it("passes every schema check", () => {
    const report = inspectDemoDataset();
    expect(report.issues).toEqual([]);
    expect(report.ok).toBe(true);
  });

  it("marks every source as unverified demo data", () => {
    for (const source of demoData.sources) {
      expect(source.provenance).toBe("demo");
      expect(source.verification).toBe("unverified_demo");
      expect(source.note.toLowerCase()).toContain("demo");
    }
  });

  it("uses https publisher links only", () => {
    for (const source of demoData.sources) {
      expect(source.url.startsWith("https://")).toBe(true);
    }
  });

  it("keeps an unsupported claim free of citations", () => {
    const unsupported = demoData.claims.filter((claim) => claim.status === "unsupported");
    expect(unsupported.length).toBeGreaterThan(0);
    for (const claim of unsupported) {
      expect(claim.sourceIds).toEqual([]);
    }
  });

  it("catches a broken reference", () => {
    const broken = { ...demoData.claims[0]!, sourceIds: ["src-does-not-exist"] };
    const issues = validateClaims([broken], demoData.sources, demoData.companies);
    expect(issues.some((issue) => issue.message.includes("Unknown source"))).toBe(true);
  });

  it("catches a demo source that claims to be verified", () => {
    const source = { ...demoData.sources[0]!, verification: "verified" as const };
    const issues = validateSources([source]);
    expect(issues.some((issue) => issue.message.includes("unverified_demo"))).toBe(true);
  });

  it("rejects an event that points at an unknown company", () => {
    const event = { ...demoData.events[0]!, companyId: "co-missing" };
    const issues = validateEvents([event], demoData.companies, demoData.claims);
    expect(issues.some((issue) => issue.message.includes("Unknown company"))).toBe(true);
  });

  it("rejects a company with no source", () => {
    const company = { ...demoData.companies[0]!, sourceIds: [] };
    const issues = validateCompanies([company], demoData.sources);
    expect(issues.some((issue) => issue.message.includes("at least one source"))).toBe(true);
  });
});
