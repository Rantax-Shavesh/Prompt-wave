import type { ReactNode } from "react";
import type { AnalysisMode, ConfidenceBand, Provenance, RiskSeverity } from "../types/domain";

type Tone = "neutral" | "signal" | "caution" | "alert" | "info";

const toneClasses: Record<Tone, string> = {
  neutral: "border-line text-mist-300",
  signal: "border-signal/40 text-signal",
  caution: "border-caution/40 text-caution",
  alert: "border-alert/40 text-alert",
  info: "border-info/40 text-info",
};

const dotClasses: Record<Tone, string> = {
  neutral: "bg-mist-500",
  signal: "bg-signal",
  caution: "bg-caution",
  alert: "bg-alert",
  info: "bg-info",
};

export function Badge({ children, tone = "neutral", dot = true }: { children: ReactNode; tone?: Tone; dot?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border bg-ink-900/60 px-2 py-[3px] text-[10px] font-medium uppercase tracking-[0.1em] ${toneClasses[tone]}`}
    >
      {dot && <span className={`size-1 rounded-full ${dotClasses[tone]}`} aria-hidden="true" />}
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
  return <Badge tone="caution">Simulated fallback</Badge>;
}

export function ConfidenceBadge({ band }: { band: ConfidenceBand }) {
  const tone: Tone = band === "high" ? "signal" : band === "medium" ? "caution" : "alert";
  return <Badge tone={tone}>{band} confidence</Badge>;
}

export function RiskBadge({ severity }: { severity: RiskSeverity }) {
  const tone: Tone = severity === "ok" ? "signal" : severity === "warning" ? "caution" : "alert";
  return <Badge tone={tone}>{severity === "ok" ? "within limit" : severity}</Badge>;
}
