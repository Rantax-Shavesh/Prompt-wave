import type { AnalysisResult, AnalystRole, Company } from "../types/domain";

export interface AnalysisRequest {
  question: string;
  companyId: string | null;
}

export interface ProviderContext {
  companies: Company[];
  clock: () => string;
  signal?: AbortSignal;
}

export type ProviderMode = "ai" | "simulated";

export interface AiProvider {
  id: string;
  label: string;
  mode: ProviderMode;
  /** True when the provider can run without human setup. */
  isConfigured: () => Promise<boolean>;
  analyze: (request: AnalysisRequest, context: ProviderContext) => Promise<AnalysisResult>;
}

export type ProviderErrorCode =
  | "not_configured"
  | "network"
  | "timeout"
  | "rate_limit"
  | "server"
  | "secret"
  | "schema"
  | "guard"
  | "provider_cooldown"
  | "unknown";

export class ProviderError extends Error {
  code: ProviderErrorCode;

  constructor(code: ProviderErrorCode, message: string) {
    super(message);
    this.name = "ProviderError";
    this.code = code;
  }
}

/** User-facing label for an analyst role. Kept out of the model prompt. */
export const roleLabels: Record<AnalystRole, string> = {
  bull: "Bull",
  bear: "Bear",
  base: "Base case",
  skeptic: "Skeptic",
};
