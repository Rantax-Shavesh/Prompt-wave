import type { RoleCase } from "../types/research";

const pct = (value: number): string => `${Math.round(value * 100)}%`;

/** A plain scale from 0 to 100 with the neutral band marked. */
export function ProbabilityScale({
  probability,
  baseRate,
  label,
}: {
  probability: number;
  baseRate: number | null;
  label: string;
}) {
  const value = Math.max(0, Math.min(1, probability));
  return (
    <div>
      <div
        className="relative h-9"
        role="img"
        aria-label={`${label}: ${pct(value)} chance, on a scale from 0 to 100 percent`}
      >
        <div className="absolute inset-x-0 top-4 h-1.5 rounded-full bg-ink-750" />
        <div className="absolute top-4 h-1.5 rounded-sm bg-ink-700" style={{ left: "45%", width: "10%" }} />
        {baseRate !== null && (
          <div className="absolute top-2 h-5 border-l border-dashed border-mist-600" style={{ left: `${baseRate * 100}%` }} />
        )}
        <div className="absolute top-2.5 h-[17px] w-0.5 bg-mist-50" style={{ left: `calc(${value * 100}% - 1px)` }} />
        <div
          className="absolute top-0 size-2 rounded-full border border-ink-900 bg-mist-50"
          style={{ left: `calc(${value * 100}% - 4px)` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-[10px] tabular-nums text-mist-600">
        <span>0</span>
        <span>neutral 45–55</span>
        <span>100</span>
      </div>
    </div>
  );
}

/** Positive and negative evidenced weight, drawn from a shared centre line. */
export function EvidenceBalance({
  positiveWeight,
  negativeWeight,
  positiveCount,
  negativeCount,
}: {
  positiveWeight: number;
  negativeWeight: number;
  positiveCount: number;
  negativeCount: number;
}) {
  const total = positiveWeight + negativeWeight;
  const positiveShare = total > 0 ? positiveWeight / total : 0.5;
  const empty = total <= 0;
  return (
    <div role="img" aria-label={`Evidence weight ${positiveWeight.toFixed(2)} for the case and ${negativeWeight.toFixed(2)} against it`}>
      <div className="flex h-3 w-full overflow-hidden rounded-sm bg-ink-800">
        {empty ? (
          <div className="h-full w-full bg-ink-750" />
        ) : (
          <>
            <div className="h-full bg-signal/80" style={{ width: `${positiveShare * 100}%` }} />
            <div className="h-full flex-1 bg-alert/70" />
          </>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-[11px]">
        <span className="flex items-center gap-1.5 text-mist-300">
          <span className="size-1.5 rounded-full bg-signal" aria-hidden="true" />
          {positiveCount} for · {positiveWeight.toFixed(2)} weight
        </span>
        <span className="flex items-center gap-1.5 text-mist-300">
          {negativeCount} against · {negativeWeight.toFixed(2)} weight
          <span className="size-1.5 rounded-full bg-alert" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}

/** Three self-assessed confidence marks on one axis, so disagreement is visible. */
export function RoleSpread({ roles }: { roles: RoleCase[] }) {
  const ordered = ["bull", "bear", "skeptic"].map((role) => roles.find((item) => item.role === role)).filter(Boolean) as RoleCase[];
  const tone = (role: string) => (role === "bull" ? "bg-signal" : role === "bear" ? "bg-alert" : "bg-caution");
  const spread = ordered.length > 1 ? Math.max(...ordered.map((r) => r.confidence)) - Math.min(...ordered.map((r) => r.confidence)) : 0;
  return (
    <div>
      <div className="relative h-10" role="img" aria-label={`Analyst self-confidence spread ${Math.round(spread * 100)} points`}>
        <div className="absolute inset-x-0 top-5 h-px bg-line" />
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
          <div key={tick} className="absolute top-3.5 h-3 w-px bg-ink-700" style={{ left: `${tick * 100}%` }} />
        ))}
        {ordered.map((role) => (
          <div key={role.role} className="absolute top-2.5 -translate-x-1/2" style={{ left: `${role.confidence * 100}%` }}>
            <div className={`size-3 rounded-full border-2 border-ink-900 ${tone(role.role)}`} />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[10px] tabular-nums text-mist-600">
        <span>0</span>
        <span>self-confidence</span>
        <span>100</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-mist-400">
        {ordered.map((role) => (
          <span key={role.role} className="flex items-center gap-1.5">
            <span className={`size-1.5 rounded-full ${tone(role.role)}`} aria-hidden="true" />
            {role.role} {pct(role.confidence)}
          </span>
        ))}
      </div>
    </div>
  );
}

export function WeightBar({ value, tone = "info" }: { value: number; tone?: "signal" | "alert" | "caution" | "info" }) {
  const colour = tone === "signal" ? "bg-signal" : tone === "alert" ? "bg-alert" : tone === "caution" ? "bg-caution" : "bg-info";
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-750">
      <div className={`h-full rounded-full ${colour}`} style={{ width: `${Math.max(2, Math.min(100, value * 100))}%` }} />
    </div>
  );
}

export function Meter({ value, limit, severity }: { value: number; limit: number; severity: "ok" | "warning" | "breach" }) {
  const width = Math.min(100, (value / Math.max(limit, 1)) * 100);
  const colour = severity === "breach" ? "bg-alert" : severity === "warning" ? "bg-caution" : "bg-signal";
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-750">
      <div className={`h-full rounded-full ${colour}`} style={{ width: `${Math.max(2, width)}%` }} />
    </div>
  );
}
