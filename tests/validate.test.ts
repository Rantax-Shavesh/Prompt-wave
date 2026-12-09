import { describe, expect, it } from "vitest";
import { validateAnalysisResult } from "../src/types/validate";

const valid = {
  roles: [
    { role: "bull", thesis: "A view.", keyPoints: ["point"], confidence: 0.6, evidenceIds: ["clm-001"] },
  ],
  forecast: {
    probability: 0.5,
    confidence: "low",
    horizonDays: 90,
    baseRate: null,
    drivers: ["a"],
    whatWouldChangeView: ["b"],
  },
};

describe("analysis result guard", () => {
  it("accepts a well-formed payload", () => {
    expect(validateAnalysisResult(valid)).toBe(true);
  });

  it("rejects a probability above 1", () => {
    expect(validateAnalysisResult({ ...valid, forecast: { ...valid.forecast, probability: 1.4 } })).toBe(false);
  });

  it("rejects a negative probability", () => {
    expect(validateAnalysisResult({ ...valid, forecast: { ...valid.forecast, probability: -0.1 } })).toBe(false);
  });

  it("rejects an empty role list", () => {
    expect(validateAnalysisResult({ ...valid, roles: [] })).toBe(false);
  });

  it("rejects a missing thesis", () => {
    expect(validateAnalysisResult({ ...valid, roles: [{ ...valid.roles[0], thesis: "  " }] })).toBe(false);
  });

  it("rejects a non-numeric confidence", () => {
    expect(validateAnalysisResult({ ...valid, roles: [{ ...valid.roles[0], confidence: "high" }] })).toBe(false);
  });

  it("rejects a non-object payload", () => {
    expect(validateAnalysisResult("not json")).toBe(false);
    expect(validateAnalysisResult(null)).toBe(false);
  });
});
