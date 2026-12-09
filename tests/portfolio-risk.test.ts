import { describe, expect, it } from "vitest";
import { demoCompanies } from "../src/data/demo/companies";
import { demoPortfolio } from "../src/data/demo/portfolio";
import { assessPortfolio, stressScenarios, stressTest } from "../src/portfolio/risk";
import type { Portfolio } from "../src/types/domain";

describe("paper portfolio risk", () => {
  const assessment = assessPortfolio(demoPortfolio, demoCompanies);

  it("computes total value from demo prices only", () => {
    expect(assessment.totalValue).toBeCloseTo(1_053_967.5, 1);
    expect(assessment.positions).toHaveLength(3);
    expect(assessment.positions.every((position) => position.lastPrice > 0)).toBe(true);
  });

  it("flags a single-position breach", () => {
    const check = assessment.report.checks.find((item) => item.id === "single-position");
    expect(check?.severity).toBe("breach");
    expect(check?.observedPct).toBeGreaterThan(demoPortfolio.limits.maxSinglePositionPct);
  });

  it("keeps the other checks inside their limits", () => {
    const sector = assessment.report.checks.find((item) => item.id === "sector");
    const gross = assessment.report.checks.find((item) => item.id === "gross");
    const cash = assessment.report.checks.find((item) => item.id === "cash");
    expect(sector?.severity).toBe("ok");
    expect(gross?.severity).toBe("ok");
    expect(cash?.severity).toBe("ok");
  });

  it("returns a warning state when a check is close to its limit", () => {
    const warningPortfolio: Portfolio = {
      ...demoPortfolio,
      cash: 760_000,
      positions: [
        { id: "pos-warn", companyId: "co-demo-energy", quantity: 100, averageCost: 2000, lastPrice: 2400, provenance: "demo" },
      ],
    };
    const result = assessPortfolio(warningPortfolio, demoCompanies);
    const check = result.report.checks.find((item) => item.id === "single-position");
    expect(check?.severity).toBe("warning");
  });

  it("shows sector exposure that adds up", () => {
    const total = assessment.sectors.reduce((sum, sector) => sum + sector.weightPct, 0);
    expect(total).toBeGreaterThan(60);
    expect(assessment.sectors[0]?.sector).toBe("Energy");
  });

  it("applies a 10 percent shock to every invested position", () => {
    const scenario = stressScenarios.find((item) => item.id === "market-10")!;
    const stress = stressTest(demoPortfolio, demoCompanies, scenario);
    // Cash is not shocked, so the portfolio loss is below 10 percent of total value.
    const expected = (assessment.investedValue * 0.1 * 100) / assessment.totalValue;
    expect(stress.lossPct).toBeCloseTo(expected, 0);
    expect(stress.lossPct).toBeLessThan(10);
    expect(stress.positions.every((position) => position.lossPct === -10)).toBe(true);
    expect(stress.stressedValue).toBeLessThan(assessment.totalValue);
  });

  it("shocks only the named sector in a sector scenario", () => {
    const scenario = stressScenarios.find((item) => item.id === "energy-25")!;
    const stress = stressTest(demoPortfolio, demoCompanies, scenario);
    const energy = stress.positions.find((position) => position.name === "Demo Energy Ltd");
    const bank = stress.positions.find((position) => position.name === "Demo Bank Ltd");
    expect(energy?.lossPct).toBeCloseTo(-25, 0);
    expect(bank?.lossPct).toBe(0);
    expect(stress.lossAmount).toBeGreaterThan(0);
  });

  it("never places an order", () => {
    const json = JSON.stringify(assessPortfolio(demoPortfolio, demoCompanies));
    expect(json).not.toMatch(/orderId|broker|tradeId/i);
  });
});
