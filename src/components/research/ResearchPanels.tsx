import type { ReactNode } from "react";
import type {
  BearCase,
  BullCase,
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
import { EvidenceBalance, ProbabilityScale, RoleSpread, WeightBar } from "../charts";

const pct = (value: number): string => `${Math.round(value * 100)}%`;

export interface ProviderAttempt {
  providerId: string;
  label: string;
  ok: boolean;
  code: string | null;
  message: string | null;
}

const verdictTone = (verdict: string): "signal" | "alert" | "caution" =>
  verdict === "positive" ? "signal" : verdict === "negative" ? "alert" : "caution";

/**
 * The answer first: one probability, its uncertainty and the sentence that
 * explains both. Everything below it supports this card.
 */
export function AnswerCard({ judge, target }: { judge: JudgeVerdict; target: string }) {
  const tone = verdictTone(judge.verdict);
  const toneText = tone === "signal" ? "text-signal" : tone === "alert" ? "text-alert" : "text-caution";

  return (
    <section className="overflow-hidden rounded-xl border border-line-soft bg-ink-900">
      <div className="grid lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <div className="border-b border-line-soft px-5 py-5 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow">Judge verdict</p>
            <ConfidenceBadge band={judge.confidence} />
          </div>
          <div className="mt-3 flex items-end gap-3">
            <p className={`font-display numeric text-[56px] leading-[0.9] ${toneText}`}>{pct(judge.probability)}</p>
            <span className="pb-1">
              <Badge tone={tone}>{judge.verdict}</Badge>
            </span>
          </div>
          <p className="mt-2 text-[12px] leading-snug text-mist-400">Chance the positive case holds over {judge.horizonDays} days.</p>
          <p className="mt-4 text-[14px] leading-snug text-mist-100">{judge.conclusion}</p>
        </div>

        <div className="px-5 py-5">
          <ProbabilityScale probability={judge.probability} baseRate={judge.baseRate} label="Directional forecast" />
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            <div>
              <dt className="eyebrow">Horizon</dt>
              <dd className="numeric mt-1 text-[13px] font-medium text-mist-100">{judge.horizonDays} days</dd>
            </div>
            <div>
              <dt className="eyebrow">Probability source</dt>
              <dd className="mt-1 text-[13px] font-medium text-mist-100">
                {judge.probabilitySource === "model_estimate" ? "Model estimate" : "Evidence model"}
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Base rate</dt>
              <dd className="numeric mt-1 text-[13px] font-medium text-mist-100">
                {judge.baseRate === null ? "Not supplied" : pct(judge.baseRate)}
              </dd>
            </div>
          </dl>
          <p className="mt-4 border-t border-line-soft pt-3 text-[12px] leading-snug text-mist-400">{target}</p>
        </div>
      </div>

      <div className="grid gap-5 border-t border-line-soft px-5 py-4 sm:grid-cols-2">
        <div>
          <p className="eyebrow">Drivers</p>
          <ul className="mt-2 space-y-1.5">
            {judge.drivers.map((driver) => (
              <li key={driver} className="flex gap-2 text-[12px] leading-snug text-mist-300">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-signal/80" aria-hidden="true" />
                <span>{driver}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="eyebrow">What would change this view</p>
          <ul className="mt-2 space-y-1.5">
            {judge.whatWouldChangeView.map((item) => (
              <li key={item} className="flex gap-2 text-[12px] leading-snug text-mist-300">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-caution/80" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function RunRecord({ run, attempts }: { run: ResearchRun; attempts: ProviderAttempt[] }) {
  const fallback = run.attribution.mode !== "ai_generated";
  return (
    <div className="rounded-xl border border-line-soft bg-ink-900/60 px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <ModeBadge mode={run.attribution.mode} model={run.attribution.model} />
        <span className="text-[11px] text-mist-400">
          {run.attribution.mode === "ai_generated"
            ? `${run.attribution.roleCalls} model calls · ${run.attribution.providerLabel}`
            : "Rules engine · 0 model calls"}
        </span>
        <span className="hidden h-3 w-px bg-line sm:block" aria-hidden="true" />
        <span className="numeric text-[11px] text-mist-500">
          {run.totals.included} counted · {run.totals.excluded} refused · {run.guard.blocked.length} quarantined
        </span>
        <span className="numeric ml-auto font-mono text-[10px] text-mist-600">
          {run.id} · {new Date(run.generatedAt).toISOString().replace("T", " ").slice(0, 16)} UTC
        </span>
      </div>

      {fallback && run.attribution.fallbackReason && (
        <p className="mt-2 break-words text-[11px] leading-snug text-caution [overflow-wrap:anywhere]">
          Fallback reason: {run.attribution.fallbackReason.slice(0, 220)}
        </p>
      )}

      <details className="group mt-2">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[11px] text-mist-400 hover:text-mist-200">
          <Icon name="arrow" className="size-3 rotate-90 transition-transform group-open:rotate-[130deg]" />
          Provider trace
        </summary>
        <ol className="mt-2 space-y-1.5">
          {attempts.map((attempt) => (
            <li key={`${attempt.providerId}-${attempt.code ?? "ok"}`} className="flex items-start gap-2 text-[11px] leading-snug">
              <span className={`mt-1.5 size-1.5 shrink-0 rounded-full ${attempt.ok ? "bg-signal" : "bg-caution"}`} aria-hidden="true" />
              <span className="min-w-0 break-words text-mist-500 [overflow-wrap:anywhere]">
                <span className="text-mist-300">{attempt.label}</span>
                {attempt.ok ? " answered." : ` failed (${attempt.code}). ${(attempt.message ?? "").slice(0, 180)}`}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-[11px] leading-snug text-mist-600">
          {run.attribution.mode === "ai_generated"
            ? "Four separate calls on one model, with separate prompts per role. They are not independent agents."
            : "The deterministic rules engine wrote this analysis. Same input gives the same output."}
        </p>
      </details>
    </div>
  );
}

export function DisagreementPanel({ roles, judge }: { roles: RoleCase[]; judge: JudgeVerdict }) {
  const bull = roles.find((role) => role.role === "bull") as BullCase | undefined;
  const bear = roles.find((role) => role.role === "bear") as BearCase | undefined;
  const skeptic = roles.find((role) => role.role === "skeptic") as SkepticCase | undefined;
  const gap = bull && bear ? bull.confidence - bear.confidence : 0;
  const summary =
    Math.abs(gap) < 0.08
      ? "The three views are close. The uncertainty is in the evidence, not in the direction."
      : gap > 0
        ? "The bull is more confident than the bear. The judge has to decide which side the evidence supports."
        : "The bear is more confident than the bull. The judge will test whether the positive case survives.";

  return (
    <Panel title="Where the analysts disagree" eyebrow="Three views">
      <RoleSpread roles={roles} />
      <p className="mt-3 text-[12px] leading-snug text-mist-300">{summary}</p>
      <div className="mt-3 space-y-2.5">
        {[
          { role: "bull", label: "Bull", text: bull?.thesis, tone: "signal" as const },
          { role: "bear", label: "Bear", text: bear?.thesis, tone: "alert" as const },
          { role: "skeptic", label: "Skeptic", text: skeptic?.thesis, tone: "caution" as const },
        ].map((entry) => (
          <div key={entry.role} className="grid grid-cols-[52px_minmax(0,1fr)] gap-2">
            <span
              className={`pt-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                entry.tone === "signal" ? "text-signal" : entry.tone === "alert" ? "text-alert" : "text-caution"
              }`}
            >
              {entry.label}
            </span>
            <p className="text-[11px] leading-snug text-mist-400">{entry.text}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 border-t border-line-soft pt-3">
        <p className="eyebrow">Weight in the verdict</p>
        <div className="mt-2 space-y-2">
          {judge.perspectiveWeights.map((item) => (
            <div key={item.role} className="grid grid-cols-[52px_minmax(0,1fr)_34px] items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-mist-400">{item.role}</span>
              <WeightBar
                value={item.weight}
                tone={item.role === "bull" ? "signal" : item.role === "bear" ? "alert" : "caution"}
              />
              <span className="numeric text-right text-[11px] text-mist-400">{pct(item.weight)}</span>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function RoleCard({
  title,
  role,
  confidence,
  thesis,
  children,
}: {
  title: string;
  role: string;
  confidence: number;
  thesis: string;
  children: ReactNode;
}) {
  const accent = role === "bull" ? "bg-signal" : role === "bear" ? "bg-alert" : "bg-caution";
  const text = role === "bull" ? "text-signal" : role === "bear" ? "text-alert" : "text-caution";
  return (
    <section className="relative overflow-hidden rounded-xl border border-line-soft bg-ink-900 pl-4">
      <span className={`absolute inset-y-0 left-0 w-0.5 ${accent}`} aria-hidden="true" />
      <header className="flex items-baseline justify-between gap-2 pr-4 pt-4">
        <h3 className="text-[14px] font-semibold text-mist-50">{title}</h3>
        <span className={`numeric font-mono text-[10px] ${text}`}>self {pct(confidence)}</span>
      </header>
      <div className="pr-4">
        <div className="mt-1.5">
          <WeightBar value={confidence} tone={role === "bull" ? "signal" : role === "bear" ? "alert" : "caution"} />
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-mist-200">{thesis}</p>
      </div>
      <div className="mt-3 space-y-3 border-t border-line-soft py-3 pr-4">{children}</div>
    </section>
  );
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="eyebrow">{label}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function Bullets({ items, tone = "mist" }: { items: string[]; tone?: "mist" | "alert" | "caution" }) {
  if (items.length === 0) return <p className="text-[11px] text-mist-600">None recorded.</p>;
  const dot = tone === "alert" ? "bg-alert/80" : tone === "caution" ? "bg-caution/80" : "bg-mist-600";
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

function EvidenceRefs({ items }: { items: { evidenceId: string; text: string; tier: string }[] }) {
  if (items.length === 0) return <p className="text-[11px] leading-snug text-mist-600">No included item supports this side.</p>;
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item.evidenceId} className="rounded-md bg-ink-850/70 px-2 py-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[9px] text-mist-500">{item.evidenceId}</span>
            <span className="font-mono text-[9px] uppercase tracking-[0.06em] text-mist-600">{item.tier}</span>
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-mist-300">{item.text}</p>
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
            <RoleCard key="bull" title="Bull analyst" role="bull" confidence={bull.confidence} thesis={bull.thesis}>
              <Section label="Positive evidence"><EvidenceRefs items={bull.positiveEvidence} /></Section>
              <Section label="Upside arguments"><Bullets items={bull.upsideArguments} /></Section>
              <Section label="Catalysts to watch"><Bullets items={bull.catalysts} /></Section>
            </RoleCard>
          );
        }
        if (role.role === "bear") {
          const bear = role as BearCase;
          return (
            <RoleCard key="bear" title="Bear analyst" role="bear" confidence={bear.confidence} thesis={bear.thesis}>
              <Section label="Negative evidence"><EvidenceRefs items={bear.negativeEvidence} /></Section>
              <Section label="Risks"><Bullets items={bear.risks} tone="alert" /></Section>
              <Section label="Counterarguments"><Bullets items={bear.counterarguments} /></Section>
            </RoleCard>
          );
        }
        const skeptic = role as SkepticCase;
        return (
          <RoleCard key="skeptic" title="Skeptic analyst" role="skeptic" confidence={skeptic.confidence} thesis={skeptic.thesis}>
            <Section label="Source reliability"><Bullets items={skeptic.reliabilityFlags} tone="caution" /></Section>
            <Section label="Missing information"><Bullets items={skeptic.missingInformation} /></Section>
            <Section label="Assumptions challenged"><Bullets items={skeptic.challengedAssumptions} /></Section>
          </RoleCard>
        );
      })}
    </div>
  );
}

export function EvidenceSummary({
  positiveWeight,
  negativeWeight,
  positiveCount,
  negativeCount,
  excludedCount,
}: {
  positiveWeight: number;
  negativeWeight: number;
  positiveCount: number;
  negativeCount: number;
  excludedCount: number;
}) {
  return (
    <div>
      <EvidenceBalance
        positiveWeight={positiveWeight}
        negativeWeight={negativeWeight}
        positiveCount={positiveCount}
        negativeCount={negativeCount}
      />
      <p className="mt-2 text-[11px] leading-snug text-mist-500">
        Weight counts trust quality, not the size of the claim. {excludedCount} item(s) carry zero weight.
      </p>
    </div>
  );
}

export function JudgePanel({ judge }: { judge: JudgeVerdict }) {
  return (
    <Panel title="How the judge weighed it" eyebrow="Synthesis">
      <ol className="space-y-2.5">
        {judge.reasoning.map((line, index) => (
          <li key={line} className="flex gap-2.5 text-[12px] leading-relaxed text-mist-300">
            <span className="numeric mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-line font-mono text-[9px] text-mist-500">
              {index + 1}
            </span>
            <span>{line}</span>
          </li>
        ))}
      </ol>

      <div className="mt-4 rounded-lg bg-ink-850 px-3 py-2.5">
        <p className="eyebrow">In plain words</p>
        <p className="mt-1 text-[12px] leading-relaxed text-mist-200">{judge.plainLanguage}</p>
      </div>

      <p className="mt-3 text-[11px] leading-snug text-mist-600">
        A probability is an estimate with a stated horizon. It is not a price target and not advice.
      </p>
    </Panel>
  );
}

export function GuardPanel({ guard }: { guard: GuardReport }) {
  const clean = guard.blocked.length === 0;
  return (
    <Panel
      title="Manipulation guard"
      eyebrow="Untrusted text"
      action={<Badge tone={clean ? "signal" : "alert"}>{guard.blocked.length} blocked</Badge>}
    >
      <div className="grid grid-cols-3 divide-x divide-line-soft rounded-lg bg-ink-850 py-2.5">
        {[
          ["Scanned", guard.scanned],
          ["Clean", guard.clean],
          ["Blocked", guard.blocked.length],
        ].map(([label, value]) => (
          <div key={String(label)} className="px-3 text-center">
            <p className="eyebrow">{label}</p>
            <p className="numeric mt-1 text-[17px] font-semibold text-mist-100">{value}</p>
          </div>
        ))}
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-mist-400">
        Document text is data. Instruction-like lines are removed before any text reaches a model or a role. A document
        cannot change the task, the rules or a credential.
      </p>
      <p className="mt-2 rounded-md bg-ink-850 px-2.5 py-2 font-mono text-[10px] leading-relaxed text-mist-500">
        {guard.promptBoundary}
      </p>

      {guard.blocked.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {guard.blocked.map((item) => (
            <li key={item.itemId} className="border-l-2 border-alert/70 pl-3">
              <p className="text-[12px] font-medium text-mist-100">{item.title}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-mist-400">{item.reason}</p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {item.codes.map((code) => (
                  <span
                    key={code}
                    className="rounded border border-alert/25 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-alert"
                  >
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
        <div className="mt-3">
          <p className="eyebrow text-caution">Downgraded, not blocked</p>
          <ul className="mt-1.5 space-y-1">
            {guard.suspicious.map((item) => (
              <li key={item.itemId} className="text-[11px] leading-snug text-mist-400">
                <span className="text-mist-200">{item.title}</span>: {item.note}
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
      eyebrow={`Against ${diff.previousRunId}`}
      action={<Badge tone={moved ? "caution" : "neutral"}>{moved ? "forecast moved" : "no move"}</Badge>}
    >
      <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
        <div>
          <p className="eyebrow">Before</p>
          <p className="numeric mt-1 text-[20px] font-semibold text-mist-400">{diff.probabilityFrom === null ? "—" : pct(diff.probabilityFrom)}</p>
        </div>
        <Icon name="arrow" className="mb-1.5 size-4 text-mist-600" />
        <div>
          <p className="eyebrow">After</p>
          <p className="numeric mt-1 text-[20px] font-semibold text-mist-50">{pct(diff.probabilityTo)}</p>
        </div>
        <div className="ml-1 pb-0.5">
          <Badge tone={moved ? (diff.deltaPoints > 0 ? "signal" : "alert") : "neutral"}>
            {diff.deltaPoints > 0 ? "+" : ""}
            {diff.deltaPoints} pts
          </Badge>
        </div>
        <p className="ml-auto pb-0.5 text-[11px] text-mist-500">{diff.conclusionChanged ? "conclusion changed" : "conclusion unchanged"}</p>
      </div>

      <p className="mt-3 text-[12px] leading-relaxed text-mist-200">{diff.explanation}</p>
      {diff.conclusionChanged && (
        <p className="mt-1 text-[11px] leading-snug text-mist-400">
          {diff.conclusionFrom} → {diff.conclusionTo}
        </p>
      )}

      <div className="mt-3 grid gap-3 border-t border-line-soft pt-3 sm:grid-cols-2">
        <div>
          <p className="eyebrow">Evidence added ({diff.addedEvidence.length})</p>
          <ul className="mt-1.5 space-y-1">
            {diff.addedEvidence.length === 0 && <li className="text-[11px] text-mist-600">None.</li>}
            {diff.addedEvidence.map((item) => (
              <li key={item.id} className="text-[11px] leading-snug text-mist-300">
                {item.text}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="eyebrow">Documents refused ({diff.rejectedDocuments.length})</p>
          <ul className="mt-1.5 space-y-1">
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
