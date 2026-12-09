import type { ReactNode } from "react";
import type { AnalysisMode, ConfidenceBand, Provenance, RiskSeverity } from "../types/domain";

type Tone = "neutral" | "signal" | "caution" | "alert" | "info";

const toneClasses: Record<Tone, string> = {
  neutral: "border-line bg-ink-800 text-mist-300",
  signal: "border-signal/40 bg-signal/10 text-signal",
  caution: "border-caution/40 bg-caution/10 text-caution",
  alert: "border-alert/40 bg-alert/10 text-alert",
  info: "border-info/40 bg-info/10 text-info",
};

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}

export function ProvenanceBadge({ provenance }: { provenance: Provenance }) {
  if (provenance === "demo") return <Badge tone="caution">Demo data</Badge>;
  return <Badge tone="signal">Live</Badge>;
}

export function ModeBadge({ mode, model }: { mode: AnalysisMode; model?: string | null }) {
  if (mode === "ai_generated") {
    return (
      <Badge tone="info">
        AI generated{model ? ` · ${model}` : ""}
      </Badge>
    );
  }
  return <Badge tone="caution">Simulated fallback · rules only</Badge>;
}

export function ConfidenceBadge({ band }: { band: ConfidenceBand }) {
  const tone: Tone = band === "high" ? "signal" : band === "medium" ? "caution" : "alert";
  return <Badge tone={tone}>{band} confidence</Badge>;
}

export function RiskBadge({ severity }: { severity: RiskSeverity }) {
  const tone: Tone = severity === "ok" ? "signal" : severity === "warning" ? "caution" : "alert";
  return <Badge tone={tone}>{severity === "ok" ? "within limit" : severity}</Badge>;
}
