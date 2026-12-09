import { describe, expect, it, vi } from "vitest";
import { runAnalysis } from "../src/ai/orchestrator";
import { ProviderError, type AiProvider } from "../src/ai/types";
import type { AnalysisResult } from "../src/types/domain";

const clock = () => "2026-12-09T00:00:00.000Z";

function aiResult(question: string): AnalysisResult {
  return {
    id: "ai-test",
    question,
    companyId: null,
    attribution: {
      mode: "ai_generated",
      providerId: "fake-ai",
      providerLabel: "Fake AI",
      model: "fake-model",
      fallbackReason: null,
    },
    roles: [{ role: "bull", thesis: "AI view", keyPoints: [], confidence: 0.5, evidenceIds: [] }],
    forecast: {
      probability: 0.55,
      confidence: "low",
      horizonDays: 90,
      baseRate: null,
      drivers: [],
      whatWouldChangeView: [],
    },
    evidenceIds: [],
    generatedAt: clock(),
    limitations: [],
  };
}

const workingAi: AiProvider = {
  id: "fake-ai",
  label: "Fake AI",
  mode: "ai",
  isConfigured: async () => true,
  analyze: async (request) => aiResult(request.question),
};

const failingAi: AiProvider = {
  id: "fake-ai",
  label: "Fake AI",
  mode: "ai",
  isConfigured: async () => true,
  analyze: async () => {
    throw new ProviderError("server", "Provider is overloaded.");
  },
};

const unconfiguredAi: AiProvider = {
  ...workingAi,
  isConfigured: async () => false,
};

describe("analysis orchestrator", () => {
  it("uses AI output when the provider answers", async () => {
    const run = await runAnalysis(
      { question: "Use the model.", companyId: null },
      { clock, providers: [workingAi] },
    );
    expect(run.result.attribution.mode).toBe("ai_generated");
    expect(run.attempts[0]?.ok).toBe(true);
  });

  it("falls back to rules when the provider fails", async () => {
    const run = await runAnalysis(
      { question: "Provider is down.", companyId: null },
      { clock, providers: [failingAi, (await import("../src/ai/deterministicProvider")).deterministicProvider] },
    );
    expect(run.result.attribution.mode).toBe("simulated_fallback");
    expect(run.attempts[0]).toMatchObject({ ok: false, code: "server" });
    expect(run.attempts.at(-1)).toMatchObject({ providerId: "deterministic", ok: true });
  });

  it("skips a provider that is not configured", async () => {
    const run = await runAnalysis(
      { question: "No key.", companyId: null },
      { clock, providers: [unconfiguredAi] },
    );
    expect(run.attempts[0]).toMatchObject({ ok: false, code: "not_configured" });
    expect(run.result.attribution.mode).toBe("simulated_fallback");
  });

  it("never throws, even when every provider fails", async () => {
    const spy = vi.fn(async () => {
      throw new Error("boom");
    });
    const broken: AiProvider = {
      ...workingAi,
      id: "broken",
      analyze: spy,
    };
    const run = await runAnalysis({ question: "All broken.", companyId: null }, { clock, providers: [broken] });
    expect(run.result.question).toBe("All broken.");
    expect(run.result.attribution.mode).toBe("simulated_fallback");
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("reports a timeout as a safe category", async () => {
    const timeouts: AiProvider = {
      ...workingAi,
      id: "slow",
      analyze: async () => {
        throw new ProviderError("timeout", "The AI provider took too long to answer.");
      },
    };
    const run = await runAnalysis({ question: "Slow.", companyId: null }, { clock, providers: [timeouts] });
    expect(run.attempts[0]?.code).toBe("timeout");
    expect(JSON.stringify(run.result)).not.toMatch(/Bearer|nvapi-/i);
  });
});
