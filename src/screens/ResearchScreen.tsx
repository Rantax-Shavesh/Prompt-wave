import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Badge, ProvenanceBadge } from "../components/Badge";
import { Icon } from "../components/Icon";
import { PageHeader } from "../components/PageHeader";
import { Panel } from "../components/Panel";
import { EvidenceCard } from "../components/research/EvidenceCard";
import { FeedComposer } from "../components/research/FeedComposer";
import {
  AnswerCard,
  DiffPanel,
  DisagreementPanel,
  EvidenceSummary,
  GuardPanel,
  JudgePanel,
  RoleCards,
  RunRecord,
} from "../components/research/ResearchPanels";
import { Button, Chip } from "../components/ui";
import { demoCompanies } from "../data/demo/companies";
import { demoEvents } from "../data/demo/events";
import { useResearch } from "../state/ResearchStore";
import { DEMO_ONLY } from "../config";

function defaultQuestion(companyId: string | null): string {
  const company = demoCompanies.find((item) => item.id === companyId);
  if (company) return `What does the latest filing trail say about ${company.name} and the next two quarters?`;
  return "Which demo company has the strongest evidence trail, and which has the weakest?";
}

export function ResearchScreen() {
  const [params] = useSearchParams();
  const { latest, history, busy, error, run } = useResearch();
  const [companyId, setCompanyId] = useState<string | null>(params.get("company"));
  const [eventId, setEventId] = useState<string | null>(params.get("event"));
  const [question, setQuestion] = useState(() => defaultQuestion(params.get("company")));
  const [questionEdited, setQuestionEdited] = useState(false);
  const [seenRunId, setSeenRunId] = useState<string | null>(null);

  useEffect(() => {
    if (!latest || latest.run.id === seenRunId) return;
    setSeenRunId(latest.run.id);
    setCompanyId(latest.run.scope.companyId);
    setEventId(latest.run.scope.eventId);
    setQuestion(latest.run.question);
    document.getElementById("run-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [latest, seenRunId]);

  const selectCompany = (id: string | null) => {
    setCompanyId(id);
    setEventId(null);
    if (!questionEdited) setQuestion(defaultQuestion(id));
  };

  const companyEvents = demoEvents.filter((event) => event.companyId === companyId);
  const company = demoCompanies.find((item) => item.id === companyId);
  const run1 = latest?.run;

  const positive = run1?.evidence.filter((item) => item.direction === "positive") ?? [];
  const negative = run1?.evidence.filter((item) => item.direction === "negative") ?? [];
  const positiveWeight = positive.reduce((sum, item) => sum + item.weight, 0);
  const negativeWeight = negative.reduce((sum, item) => sum + item.weight, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Research desk"
        title="One question. Three views. One verdict."
        description="Pick a company or a dated event. The bull, bear and skeptic read the same evidence. A judge weighs them and states a probability, a horizon and a confidence band."
        meta={
          <>
            <ProvenanceBadge provenance="demo" />
            <Badge tone="info">Bull · Bear · Skeptic · Judge</Badge>
            {DEMO_ONLY && <Badge tone="caution">Deterministic build</Badge>}
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-mist-600">
              {history.length} run(s) this session
            </span>
          </>
        }
        actions={
          <a
            href="#judge-tools"
            className="hidden items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[12px] text-mist-300 hover:text-mist-50 sm:inline-flex"
          >
            Judge tools <Icon name="arrow" className="size-3.5 rotate-90" />
          </a>
        }
      />

      <section className="rounded-xl border border-line-soft bg-ink-900">
        <div className="border-b border-line-soft px-4 py-3.5 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">1 · Scope</p>
            <p className="text-[11px] text-mist-500">{company ? company.exchange : "All companies"}</p>
          </div>
          <div className="mt-2.5 -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 no-scrollbar" role="group" aria-label="Research scope">
            <Chip active={companyId === null} onClick={() => selectCompany(null)}>
              Whole market
            </Chip>
            {demoCompanies.map((item) => (
              <Chip key={item.id} active={companyId === item.id} onClick={() => selectCompany(item.id)}>
                {item.ticker}
              </Chip>
            ))}
          </div>
          <p className="mt-1.5 text-[12px] leading-snug text-mist-400">
            {company
              ? company.summary
              : "Every seeded demo claim is in scope. This is the widest and least specific run."}
          </p>
        </div>

        <div className="grid gap-4 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
          <div>
            <label htmlFor="research-question" className="eyebrow">
              2 · Question
            </label>
            <textarea
              id="research-question"
              value={question}
              onChange={(event) => {
                setQuestion(event.target.value);
                setQuestionEdited(true);
              }}
              maxLength={280}
              className="mt-1.5 min-h-[72px] w-full resize-y rounded-lg border border-line bg-ink-850 px-3 py-2.5 text-[13px] leading-relaxed text-mist-100 outline-none transition-colors placeholder:text-mist-600 focus:border-signal/70"
            />
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                onClick={() => void run({ question, companyId, eventId })}
                disabled={busy || question.trim().length === 0}
              >
                <Icon name="spark" className="size-4" />
                {busy ? "Running analysis…" : "Run research"}
              </Button>
              <a href="#judge-tools" className="text-[11px] text-mist-400 underline underline-offset-2 sm:hidden">
                Judge test cases
              </a>
            </div>
            {error && (
              <p role="alert" className="mt-2 text-[12px] text-alert">
                {error}
              </p>
            )}
          </div>

          <div className="rounded-lg bg-ink-850/70 px-3 py-2.5">
            <p className="eyebrow">Run settings</p>
            <div className="mt-2 flex items-center justify-between gap-2 text-[12px]">
              <span className="text-mist-400">Scope</span>
              <span className="text-right font-medium text-mist-100">{company?.name ?? "Whole demo market"}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[12px]">
              <span className="text-mist-400">Horizon</span>
              <span className="numeric font-medium text-mist-100">90 days</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[12px]">
              <span className="text-mist-400">AI path</span>
              <span className="font-medium text-mist-100">{DEMO_ONLY ? "Off in this build" : "4 calls, then fallback"}</span>
            </div>

            {companyEvents.length > 0 && (
              <label className="mt-3 block">
                <span className="text-[11px] text-mist-400">Research event (optional)</span>
                <select
                  value={eventId ?? ""}
                  onChange={(event) => setEventId(event.target.value || null)}
                  className="mt-1 h-9 w-full rounded-md border border-line bg-ink-900 px-2 text-[12px] text-mist-100 outline-none focus:border-signal/70"
                >
                  <option value="">All events for this company</option>
                  {companyEvents.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.date} · {event.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      </section>

      {busy && (
        <section aria-live="polite" className="rounded-xl border border-line-soft bg-ink-900 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="size-2 animate-pulse rounded-full bg-signal" aria-hidden="true" />
            <p className="text-[13px] font-medium text-mist-100">Running the desk</p>
          </div>
          <p className="mt-1 text-[12px] text-mist-400">
            {DEMO_ONLY
              ? "The deterministic rules engine is scoring the evidence."
              : "On the AI path this is four separate calls: bull, bear, skeptic, then judge. If any call fails, the rules engine takes over."}
          </p>
          <div className="mt-3 space-y-1.5" aria-hidden="true">
            {[100, 88, 94, 72].map((width) => (
              <div key={width} className="h-2 animate-pulse rounded bg-ink-750" style={{ width: `${width}%` }} />
            ))}
          </div>
        </section>
      )}

      {run1 ? (
        <div id="run-results" className="space-y-4 scroll-mt-4">
          <RunRecord run={run1} attempts={latest.attempts} />
          {latest.diff && <DiffPanel diff={latest.diff} />}

          <AnswerCard judge={run1.judge} target={run1.forecastTarget} />

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <Panel
              title="What the evidence says"
              eyebrow="Counted weight"
              action={
                <Link to="/evidence" className="inline-flex items-center gap-1 text-[11px] text-mist-300 hover:text-mist-50">
                  Evidence desk <Icon name="arrow" className="size-3" />
                </Link>
              }
            >
              <EvidenceSummary
                positiveWeight={positiveWeight}
                negativeWeight={negativeWeight}
                positiveCount={positive.length}
                negativeCount={negative.length}
                excludedCount={run1.excluded.length}
              />

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="eyebrow text-signal">Supporting the case</p>
                  <div className="mt-2 space-y-2">
                    {positive.slice(0, 2).map((item) => (
                      <EvidenceCard key={item.id} item={item} compact />
                    ))}
                    {positive.length === 0 && <p className="text-[11px] text-mist-600">No included item supports the case.</p>}
                  </div>
                </div>
                <div>
                  <p className="eyebrow text-alert">Against the case</p>
                  <div className="mt-2 space-y-2">
                    {negative.slice(0, 2).map((item) => (
                      <EvidenceCard key={item.id} item={item} compact />
                    ))}
                    {negative.length === 0 && <p className="text-[11px] text-mist-600">No included item argues against the case.</p>}
                  </div>
                </div>
              </div>
            </Panel>

            <DisagreementPanel roles={run1.roles} judge={run1.judge} />
          </div>

          <div>
            <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-mist-50">The three analyst views</h2>
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-mist-600">
                {run1.attribution.mode === "ai_generated" ? "scripted prompts, one model" : "rules engine, not agents"}
              </span>
            </div>
            <RoleCards roles={run1.roles} />
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <GuardPanel guard={run1.guard} />
            <JudgePanel judge={run1.judge} />
          </div>

          <details className="rounded-xl border border-line-soft bg-ink-900/50 px-4 py-3">
            <summary className="cursor-pointer text-[12px] font-medium text-mist-300 hover:text-mist-100">
              Limits of this run
            </summary>
            <ul className="mt-2 space-y-1.5">
              {run1.limitations.map((line) => (
                <li key={line} className="flex gap-2 text-[11px] leading-snug text-mist-400">
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-mist-600" aria-hidden="true" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      ) : (
        !busy && (
          <Panel title="No run in this session" eyebrow="Step 2">
            <p className="text-[12px] leading-relaxed text-mist-300">
              Choose a scope above and press <span className="text-mist-100">Run research</span>. The desk needs no key
              to run. If the AI provider is not reachable it uses the rules engine and says so.
            </p>
          </Panel>
        )
      )}

      <div id="judge-tools" className="scroll-mt-4">
        <FeedComposer />
      </div>
    </div>
  );
}
