import { demoCompanies } from "../data/demo/companies";
import { deterministicProvider } from "./deterministicProvider";
import { nimProvider } from "./nimProvider";
import { ProviderError, type AiProvider, type AnalysisRequest, type ProviderContext } from "./types";

/**
 * Runs an analysis and never throws.
 * Order: NVIDIA NIM when configured, then the deterministic fallback.
 */

export interface AnalysisRun {
  result: Awaited<ReturnType<AiProvider["analyze"]>>;
  attempts: { providerId: string; label: string; ok: boolean; code: string | null; message: string | null }[];
}

export interface RunOptions {
  clock?: () => string;
  signal?: AbortSignal;
  /** Injection point for tests. */
  providers?: AiProvider[];
}

export const defaultProviders: AiProvider[] = [nimProvider, deterministicProvider];

function reasonFrom(error: unknown): { code: string; message: string } {
  if (error instanceof ProviderError) return { code: error.code, message: error.message };
  if (error instanceof Error) return { code: "unknown", message: error.message };
  return { code: "unknown", message: "Unknown provider failure." };
}

export async function runAnalysis(request: AnalysisRequest, options: RunOptions = {}): Promise<AnalysisRun> {
  const providers = options.providers ?? defaultProviders;
  const context: ProviderContext = {
    companies: demoCompanies,
    clock: options.clock ?? (() => new Date().toISOString()),
    signal: options.signal,
  };

  const attempts: AnalysisRun["attempts"] = [];

  for (const provider of providers) {
    try {
      const configured = await provider.isConfigured();
      if (!configured) {
        attempts.push({
          providerId: provider.id,
          label: provider.label,
          ok: false,
          code: "not_configured",
          message: "Provider is not configured on this server.",
        });
        continue;
      }
      const result = await provider.analyze(request, context);
      attempts.push({ providerId: provider.id, label: provider.label, ok: true, code: null, message: null });
      return { result, attempts };
    } catch (error) {
      const reason = reasonFrom(error);
      attempts.push({
        providerId: provider.id,
        label: provider.label,
        ok: false,
        code: reason.code,
        message: reason.message,
      });
    }
  }

  // Every provider failed, including the fallback. Keep the interface alive.
  const fallback = await deterministicProvider.analyze(request, context);
  fallback.attribution.fallbackReason = "every provider failed";
  return {
    result: fallback,
    attempts: [
      ...attempts,
      { providerId: "deterministic", label: "Deterministic rules engine", ok: true, code: null, message: null },
    ],
  };
}

/** Safe status read used by the shell. It never exposes a key or a provider payload. */
export async function getProviderHealth(): Promise<{ configured: boolean; providerId: string }> {
  try {
    const configured = await nimProvider.isConfigured();
    return { configured, providerId: nimProvider.id };
  } catch {
    return { configured: false, providerId: nimProvider.id };
  }
}

export { deterministicProvider, nimProvider };
