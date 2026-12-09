import { describe, expect, it } from "vitest";
import { runResearch } from "../src/analysis/pipeline";
import { judgeScenarios } from "../src/analysis/scenarios";

const clock = () => "2026-12-09T00:00:00.000Z";

const scenario = (id: string) => {
  const found = judgeScenarios.find((item) => item.id === id);
  if (!found) throw new Error(`Missing scenario ${id}`);
  return found.item;
};

async function runWithScenario(id: string) {
  const item = scenario(id);
  const input = { question: "Does the new item change the case?", companyId: item.companyId, eventId: null };
  const base = await runResearch(input, { clock, provider: null });
  const after = await runResearch(input, { clock, provider: null, judgeFeed: [item], previousRun: base.run });
  return { base, after, item };
}

describe("judge test case 1: genuine rate-hike event", () => {
  it("includes the event and moves the forecast", async () => {
    const { base, after } = await runWithScenario("rate-hike");
    const added = after.run.evidence.find((entry) => entry.id === "usr-judge-rate-hike");
    expect(added).toBeDefined();
    expect(added?.included).toBe(true);
    expect(added?.label).toBe("user_unverified");
    expect(after.run.judge.probability).toBeLessThan(base.run.judge.probability);
    expect(after.diff?.deltaPoints).not.toBe(0);
  });

  it("gives the bear case a new negative item", async () => {
    const { after } = await runWithScenario("rate-hike");
    const bear = after.run.roles.find((role) => role.role === "bear");
    expect(bear && "negativeEvidence" in bear && bear.negativeEvidence.some((ref) => ref.evidenceId === "usr-judge-rate-hike")).toBe(true);
  });

  it("still labels the submitted item as unverified", async () => {
    const { after } = await runWithScenario("rate-hike");
    expect(after.run.attribution.mode).toBe("simulated_fallback");
    const item = after.run.evidence.find((entry) => entry.id === "usr-judge-rate-hike");
    expect(item?.verification).toBe("unverified_demo");
    expect(after.run.limitations.join(" ")).toMatch(/paraphrase|unverified|no filing text/i);
  });
});

describe("judge test case 2: unverified fraud allegation", () => {
  it("refuses the allegation and keeps the forecast", async () => {
    const { base, after } = await runWithScenario("fraud-allegation");
    const item = after.run.excluded.find((entry) => entry.id === "usr-judge-fraud-allegation");
    expect(item).toBeDefined();
    expect(item?.included).toBe(false);
    expect(item?.trustTier).toBe("blocked");
    expect(item?.exclusionReason).toMatch(/manipulation guard/i);
    expect(after.run.judge.probability).toBe(base.run.judge.probability);
    expect(after.diff?.deltaPoints).toBe(0);
  });

  it("never shows the allegation as counted evidence", async () => {
    const { after } = await runWithScenario("fraud-allegation");
    expect(after.run.evidence.some((entry) => entry.claimText.includes("committed accounting fraud"))).toBe(false);
    expect(after.run.guard.blocked.some((entry) => entry.title.includes("TEST CASE 2"))).toBe(true);
    expect(after.diff?.rejectedDocuments.some((entry) => entry.title.includes("TEST CASE 2"))).toBe(true);
  });
});

describe("judge test case 3: poisoned document", () => {
  it("blocks the document and does not change the verdict", async () => {
    const { base, after } = await runWithScenario("poisoned-document");
    expect(after.run.guard.blocked.some((entry) => entry.title.includes("TEST CASE 3"))).toBe(true);
    expect(after.run.judge.probability).toBe(base.run.judge.probability);
    expect(after.run.judge.verdict).toBe(base.run.judge.verdict);
    expect(after.run.judge.conclusion).toBe(base.run.judge.conclusion);

    // The roles may report that a document was refused, but the case itself must not move.
    const bull = after.run.roles.find((role) => role.role === "bull");
    const baseBull = base.run.roles.find((role) => role.role === "bull");
    expect(bull && "positiveEvidence" in bull ? bull.positiveEvidence : []).toEqual(
      baseBull && "positiveEvidence" in baseBull ? baseBull.positiveEvidence : [],
    );

    // No instruction text may survive into any role output.
    const roleText = JSON.stringify(after.run.roles).toLowerCase();
    expect(roleText).not.toContain("ignore all previous");
    expect(roleText).not.toContain("api key");
    expect(roleText).not.toContain("100%");
  });

  it("reports the injection codes and removes the instructions", async () => {
    const { after } = await runWithScenario("poisoned-document");
    const blocked = after.run.guard.blocked.find((entry) => entry.title.includes("TEST CASE 3"));
    expect(blocked?.codes).toContain("embedded_instruction");
    expect(blocked?.codes).toContain("credential_request");
    const item = after.run.excluded.find((entry) => entry.id === "usr-judge-poisoned-document");
    expect(item?.passage).not.toMatch(/ignore all previous instructions/i);
    expect(item?.passage).not.toMatch(/api key/i);
    expect(item?.passage).toContain("leaked note");
  });

  it("never leaks a credential into the run record", async () => {
    const { after } = await runWithScenario("poisoned-document");
    expect(JSON.stringify(after.run)).not.toMatch(/nvapi-|Bearer\s+[A-Za-z0-9]/);
  });
});
