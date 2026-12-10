import type { ReactNode } from "react";
import type {
  BullCase,
  BearCase,
  GuardReport,
  JudgeVerdict,
  ResearchRun,
  RoleCase,
  RunDiff,
  SkepticCase,
} from "../../types/research";
import { Badge, ConfidenceBadge, ModeBadge } from "../Badge";
import { Icon } from "../Icon";
import { Panel } from "../Panel";

const pct = (value: number): string => `${Math.round(value * 100)}%`;

export function ProbabilityBar({ value, tone = "signal" }: { value: number; tone?: "signal" | "caution" | "alert" }) {
  const colour = tone === "alert" ? "bg-alert" : tone === "caution" ? "bg-caution" : "bg-signal";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-ink-700" aria-hidden="true">
      <div className={`h-full rounded-full ${colour}`} style={{ width: `${Math.max(2, Math.min(100, value * 100))}%` }} />
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-md border border-line-soft bg-ink-850/60 px-2.5 py-2">
      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-mist-500">{label}</p>
      <p className="numeric mt-0.5 text-[13px] font-semibold text-mist-100">{value}</p>
      {hint && <p className="mt-0.5 text-[10px] leading-snug text-mist-500">{hint}</p>}
    </div>
  );
}

export interface ProviderAttempt {
  providerId: string;
  label: string;
  ok: boolean;
  code: string | null;
  message: string | null;
}

export function RunSummary({ run, attempts }: { run: ResearchRun; attempts: ProviderAttempt[] }) {
  return (
    <Panel
      title="Run record"
      eyebrow="How this answer was made"
      action={<ModeBadge mode={run.attribution.mode} model={run.attribution.model} />}
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Provider" value={run.attribution.providerLabel} hint={run.attribution.mode === "ai_generated" ? "Model calls succeeded" : "Rules engine, no model call"} />
        <Stat label="Model calls" value={run.attribution.roleCalls === 0 ? "0" : String(run.attribution.roleCalls)} hint="Bull, bear, skeptic, judge" />
        <Stat label="Evidence used" value={`${run.totals.included} / ${run.totals.included + run.totals.excluded}`} hint={`${run.totals.excluded} refused`} />
        <Stat label="Quarantined" value={String(run.totals.quarantinedDocuments)} hint="Instruction-like docs" />
      </div>

      <ol className="mt-3 space-y-1.5">
        {attempts.map((attempt) => (
          <li key={`${attempt.providerId}-${attempt.code ?? "ok"}`} className="flex items-start gap-2 text-[12px] leading-snug">
            <span
              className={`mt-1 size-1.5 shrink-0 rounded-full ${attempt.ok ? "bg-signal" : "bg-caution"}`}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] text-mist-500">
              <span className="text-mist-300">{attempt.label}</span>
              {attempt.ok
                ? " answered."
                : ` was skipped or failed (${attempt.code}). ${(attempt.message ?? "").slice(0, 180)}`}
            </span>
          </li>
        ))}
      </ol>

      {run.attribution.fallbackReason && (
        <p className="mt-2 break-words [overflow-wrap:anywhere] rounded-md border border-caution/20 bg-caution/[0.05] px-2.5 py-2 text-[11px] leading-snug text-caution">
          Simulated fallback: {run.attribution.fallbackReason}
        </p>
      )}

      <p className="mt-2 break-words font-mono text-[10px] text-mist-600">
        {run.id} · {new Date(run.generatedAt).toISOString().replace("T", " ").slice(0, 19)} UTC
      </p>
    </Panel>
  );
}

export function ForecastCard({ judge, target }: { judge: JudgeVerdict; target: string }) {
  const tone = judge.verdict === "positive" ? "signal" : judge.verdict === "negative" ? "alert" : "caution";
  return (
    <Panel
      title="Directional forecast"
      eyebrow="Judge verdict"
      action={
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <ConfidenceBadge band={judge.confidence} />
          <Badge tone="neutral">{judge.horizonDays} days</Badge>
        </div>
      }
    >
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className={`numeric text-4xl font-semibold leading-none ${tone === "alert" ? "text-alert" : tone === "signal" ? "text-signal" : "text-caution"}`}>
            {pct(judge.probability)}
          </p>
          <p className="mt-1 text-[12px] leading-snug text-mist-400">Chance the positive case holds over {judge.horizonDays} days.</p>
        </div>
        <Badge tone={judge.verdict === "positive" ? "signal" : judge.verdict === "negative" ? "alert" : "caution"}>
          {judge.verdict}
        </Badge>
      </div>

      <div className="mt-3">
        <ProbabilityBar value={judge.probability} tone={tone === "alert" ? "alert" : tone === "signal" ? "signal" : "caution"} />
      </div>

      <p className="mt-3 text-[13px] font-medium leading-snug text-mist-100">{judge.conclusion}</p>
      <p className="mt-1.5 text-[11px] leading-snug text-mist-500">{target}</p>

      <dl className="mt-3 grid grid-cols-2 gap-2">
        <Stat label="Probability source" value={judge.probabilitySource === "model_estimate" ? "Model estimate" : "Evidence model"} hint="Rules on trust weight" />
        <Stat label="Base rate" value={judge.baseRate === null ? "Not supplied" : pct(judge.baseRate)} hint="Shown, never hidden" />
      </dl>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-500">Drivers</p>
          <ul className="mt-1.5 space-y-1.5">
            {judge.drivers.map((driver) => (
              <li key={driver} className="flex gap-2 text-[12px] leading-snug text-mist-300">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-signal/70" aria-hidden="true" />
                <span>{driver}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-500">What would change this view</p>
          <ul className="mt-1.5 space-y-1.5">
            {judge.whatWouldChangeView.map((item) => (
              <li key={item} className="flex gap-2 text-[12px] leading-snug text-mist-300">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-caution/70" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  );
}

export function JudgePanel({ judge }: { judge: JudgeVerdict }) {
  return (
    <Panel title="Synthesis" eyebrow="Judge">
      <ul className="space-y-2">
        {judge.reasoning.map((line) => (
          <li key={line} className="flex gap-2 text-[12px] leading-relaxed text-mist-300">
            <Icon name="check" className="mt-0.5 size-3.5 shrink-0 text-info/70" />
            <span>{line}</span>
          </li>
        ))}
      </ul>

      <div className="mt-3 space-y-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-500">Weight given to each view</p>
        {judge.perspectiveWeights.map((item) => (
          <div key={item.role}>
            <div className="flex items-baseline justify-between gap-2 text-[11px]">
              <span className="font-medium uppercase tracking-wide text-mist-300">{item.role}</span>
              <span className="numeric text-mist-500">{pct(item.weight)}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-700">
              <div
                className={item.role === "bull" ? "h-full bg-signal" : item.role === "bear" ? "h-full bg-alert" : "h-full bg-caution"}
                style={{ width: `${Math.max(2, Math.min(100, item.weight * 100))}%` }}
              />
            </div>
            <p className="mt-0.5 text-[10px] leading-snug text-mist-600">{item.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 rounded-md border border-info/25 bg-info/[0.06] px-3 py-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-info">In plain words</p>
        <p className="mt-1 text-[12px] leading-relaxed text-mist-200">{judge.plainLanguage}</p>
      </div>
    </Panel>
  );
}

function EvidenceRefList({ items }: { items: { evidenceId: string; text: string; tier: string }[] }) {
  if (items.length === 0) {
    return <p className="text-[11px] leading-snug text-mist-600">No included item supports this side.</p>;
  }
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item.evidenceId} className="flex gap-2 text-[11px] leading-snug text-mist-300">
          <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-mist-600">{item.evidenceId}</span>
          <span className="flex-1">{item.text}</span>
          <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-mist-600">{item.tier}</span>
        </li>
      ))}
    </ul>
  );
}

function RoleShell({
  title,
  role,
  tone,
  confidence,
  thesis,
  children,
}: {
  title: string;
  role: string;
  tone: "signal" | "alert" | "caution";
  confidence: number;
  thesis: string;
  children: ReactNode;
}) {
  const border = tone === "signal" ? "border-signal/30" : tone === "alert" ? "border-alert/30" : "border-caution/30";
  const text = tone === "signal" ? "text-signal" : tone === "alert" ? "text-alert" : "text-caution";
  return (
    <section className={`rounded-lg border bg-ink-900/70 ${border}`}>
      <header className="flex items-center justify-between gap-2 border-b border-line-soft px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Icon name={role === "bull" ? "chart" : role === "bear" ? "alert" : "shield"} className={`size-4 ${text}`} />
          <h3 className="text-[13px] font-semibold text-mist-50">{title}</h3>
        </div>
        <span className="numeric font-mono text-[10px] text-mist-500">self {pct(confidence)}</span>
      </header>
      <div className="space-y-2.5 px-3 py-3">
        <p className="text-[12px] leading-relaxed text-mist-200">{thesis}</p>
        {children}
      </div>
    </section>
  );
}

function Block({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-mist-500">{label}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function Bullets({ items, tone = "mist" }: { items: string[]; tone?: "mist" | "alert" | "caution" }) {
  if (items.length === 0) return <p className="text-[11px] text-mist-600">None recorded.</p>;
  const dot = tone === "alert" ? "bg-alert/70" : tone === "caution" ? "bg-caution/70" : "bg-mist-600";
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item} className="flex gap-2 text-[11px] leading-snug text-mist-300">
          <span className={`mt-1.5 size-1 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function RoleCards({ roles }: { roles: RoleCase[] }) {
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      {roles.map((role) => {
        if (role.role === "bull") {
          const bull = role as BullCase;
          return (
            <RoleShell key="bull" title="Bull analyst" role="bull" tone="signal" confidence={bull.confidence} thesis={bull.thesis}>
              <Block label="Positive evidence"><EvidenceRefList items={bull.positiveEvidence} /></Block>
              <Block label="Upside arguments"><Bullets items={bull.upsideArguments} /></Block>
              <Block label="Catalysts to watch"><Bullets items={bull.catalysts} /></Block>
            </RoleShell>
          );
        }
        if (role.role === "bear") {
          const bear = role as BearCase;
          return (
            <RoleShell key="bear" title="Bear analyst" role="bear" tone="alert" confidence={bear.confidence} thesis={bear.thesis}>
              <Block label="Negative evidence"><EvidenceRefList items={bear.negativeEvidence} /></Block>
              <Block label="Risks"><Bullets items={bear.risks} tone="alert" /></Block>
              <Block label="Counterarguments"><Bullets items={bear.counterarguments} /></Block>
            </RoleShell>
          );
        }
        const skeptic = role as SkepticCase;
        return (
          <RoleShell key="skeptic" title="Skeptic analyst" role="skeptic" tone="caution" confidence={skeptic.confidence} thesis={skeptic.thesis}>
            <Block label="Source reliability"><Bullets items={skeptic.reliabilityFlags} tone="caution" /></Block>
            <Block label="Missing information"><Bullets items={skeptic.missingInformation} /></Block>
            <Block label="Assumptions challenged"><Bullets items={skeptic.challengedAssumptions} /></Block>
          </RoleShell>
        );
      })}
    </div>
  );
}

export function GuardPanel({ guard }: { guard: GuardReport }) {
  return (
    <Panel
      title="Manipulation guard"
      eyebrow="Untrusted text"
      action={<Badge tone={guard.blocked.length > 0 ? "alert" : "signal"}>{guard.blocked.length} blocked</Badge>}
    >
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Scanned" value={String(guard.scanned)} />
        <Stat label="Clean" value={String(guard.clean)} />
        <Stat label="Blocked" value={String(guard.blocked.length)} />
      </div>

      <p className="mt-2.5 text-[11px] leading-relaxed text-mist-400">
        Document text is handled as data. Instruction-like lines are removed before any text can reach a model or a
        role. A document cannot change the task, the rules or a credential.
      </p>
      <p className="mt-1.5 rounded-md border border-line-soft bg-ink-850/60 px-2.5 py-2 font-mono text-[10px] leading-relaxed text-mist-500">
        {guard.promptBoundary}
      </p>

      {guard.blocked.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {guard.blocked.map((item) => (
            <li key={item.itemId} className="rounded-md border border-alert/25 bg-alert/[0.05] px-2.5 py-2">
              <p className="text-[12px] font-medium text-mist-100">{item.title}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-mist-400">{item.reason}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {item.codes.map((code) => (
                  <span key={code} className="rounded border border-alert/30 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-alert">
                    {code.replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[11px] leading-snug text-mist-500">
          No instruction-like text or unsupported allegation was found in this run. Clean is not proof of truth: the
          evidence is still unverified.
        </p>
      )}

      {guard.suspicious.length > 0 && (
        <div className="mt-2">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-caution">Downgraded, not blocked</p>
          <ul className="mt-1 space-y-1">
            {guard.suspicious.map((item) => (
              <li key={item.itemId} className="text-[11px] leading-snug text-mist-400">
                {item.title}: {item.note}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}

export function DiffPanel({ diff }: { diff: RunDiff }) {
  const moved = diff.deltaPoints !== 0;
  return (
    <Panel
      title="What changed on the rerun"
      eyebrow={`Compared with ${diff.previousRunId}`}
      action={<Badge tone={moved ? "caution" : "neutral"}>{moved ? "forecast moved" : "no move"}</Badge>}
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Probability before" value={diff.probabilityFrom === null ? "—" : pct(diff.probabilityFrom)} />
        <Stat label="Probability after" value={pct(diff.probabilityTo)} />
        <Stat label="Change" value={`${diff.deltaPoints > 0 ? "+" : ""}${diff.deltaPoints} pts`} />
        <Stat label="Conclusion" value={diff.conclusionChanged ? "changed" : "unchanged"} />
      </div>

      <p className="mt-3 text-[12px] leading-relaxed text-mist-200">{diff.explanation}</p>
      {diff.conclusionChanged && (
        <p className="mt-1.5 text-[11px] leading-snug text-mist-400">
          {diff.conclusionFrom} → {diff.conclusionTo}
        </p>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-500">Evidence added ({diff.addedEvidence.length})</p>
          <ul className="mt-1 space-y-1">
            {diff.addedEvidence.length === 0 && <li className="text-[11px] text-mist-600">None.</li>}
            {diff.addedEvidence.map((item) => (
              <li key={item.id} className="text-[11px] leading-snug text-mist-300">
                {item.text}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-500">Documents refused ({diff.rejectedDocuments.length})</p>
          <ul className="mt-1 space-y-1">
            {diff.rejectedDocuments.length === 0 && <li className="text-[11px] text-mist-600">None.</li>}
            {diff.rejectedDocuments.map((item) => (
              <li key={item.title} className="text-[11px] leading-snug text-mist-300">
                <span className="text-mist-100">{item.title}</span> — {item.reason}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  );
}
