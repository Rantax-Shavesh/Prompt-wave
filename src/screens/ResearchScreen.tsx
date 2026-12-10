import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Badge, ProvenanceBadge } from "../components/Badge";
import { Icon } from "../components/Icon";
import { PageHeader } from "../components/PageHeader";
import { Panel } from "../components/Panel";
import { EvidenceCard } from "../components/research/EvidenceCard";
import { FeedComposer } from "../components/research/FeedComposer";
import { DiffPanel, ForecastCard, GuardPanel, JudgePanel, RoleCards, RunSummary } from "../components/research/ResearchPanels";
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

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Research workflow"
        title="One question. Three views. One verdict."
        description="Pick a company or a dated event, then run the desk. The bull, bear and skeptic read the same evidence. A judge weighs them and states a probability with a horizon and a confidence band."
        meta={
          <>
            <ProvenanceBadge provenance="demo" />
            <Badge tone="info">Bull · Bear · Skeptic · Judge</Badge>
            {DEMO_ONLY ? <Badge tone="caution">Deterministic demo build</Badge> : null}
            <Badge tone={latest?.run.attribution.mode === "ai_generated" ? "signal" : "caution"}>
              {latest?.run.attribution.mode === "ai_generated" ? "Model calls used" : "Rules engine ready"}
            </Badge>
          </>
        }
      />

      <Panel title="Scope and question" eyebrow="Step 1">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => selectCompany(null)}
            aria-pressed={companyId === null}
            className={`rounded-md border px-2.5 py-1.5 text-[12px] ${
              companyId === null ? "border-signal/40 bg-signal/10 text-signal" : "border-line bg-ink-800 text-mist-300"
            }`}
          >
            Whole market
          </button>
          {demoCompanies.map((company) => (
            <button
              key={company.id}
              type="button"
              onClick={() => selectCompany(company.id)}
              aria-pressed={companyId === company.id}
              className={`rounded-md border px-2.5 py-1.5 text-[12px] ${
                companyId === company.id
                  ? "border-signal/40 bg-signal/10 text-signal"
                  : "border-line bg-ink-800 text-mist-300"
              }`}
            >
              {company.ticker}
            </button>
          ))}
        </div>

        <p className="mt-2 text-[12px] leading-snug text-mist-400">
          {companyId
            ? demoCompanies.find((item) => item.id === companyId)?.summary
            : "Every seeded demo claim is in scope. This is the widest and least specific run."}
        </p>

        {companyEvents.length > 0 && (
          <label className="mt-3 block">
            <span className="text-[11px] text-mist-400">Research event (optional)</span>
            <select
              value={eventId ?? ""}
              onChange={(event) => setEventId(event.target.value || null)}
              className="mt-1 w-full rounded-md border border-line bg-ink-850 px-2.5 py-2 text-[13px] text-mist-100 outline-none focus:border-signal/60"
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

        <label className="mt-3 block">
          <span className="text-[11px] text-mist-400">Question</span>
          <textarea
            value={question}
            onChange={(event) => {
              setQuestion(event.target.value);
              setQuestionEdited(true);
            }}
            className="mt-1 min-h-20 w-full resize-y rounded-md border border-line bg-ink-850 px-2.5 py-2 text-[13px] text-mist-100 outline-none focus:border-signal/60"
            maxLength={280}
          />
        </label>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy || question.trim().length === 0}
            onClick={() => void run({ question, companyId, eventId })}
            className="inline-flex items-center gap-2 rounded-md border border-signal/40 bg-signal/15 px-3.5 py-2 text-[13px] font-semibold text-signal disabled:opacity-40"
          >
            <Icon name="spark" className="size-4" />
            {busy ? "Running…" : "Run research"}
          </button>
          <a href="#judge-tools" className="text-[11px] text-mist-400 underline underline-offset-2">
            Judge test cases
          </a>
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-mist-600">
            {history.length} run(s) this session
          </span>
        </div>

        {busy && (
          <p className="mt-2 text-[11px] leading-snug text-info">
            Running the pipeline. On the AI path this is four separate calls: bull, bear, skeptic, then judge.
          </p>
        )}
        {error && <p className="mt-2 text-[11px] text-alert">{error}</p>}
      </Panel>

      {latest ? (
        <div id="run-results" className="space-y-4 scroll-mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">{latest.run.scope.companyName}</Badge>
            {latest.run.scope.eventTitle && <Badge tone="neutral">{latest.run.scope.eventTitle}</Badge>}
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-mist-600">
              {latest.run.totals.included} counted · {latest.run.totals.excluded} refused ·{" "}
              {latest.run.guard.blocked.length} quarantined
            </span>
          </div>

          <RunSummary run={latest.run} attempts={latest.attempts} />
          {latest.diff && <DiffPanel diff={latest.diff} />}

          <div className="grid gap-4 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <ForecastCard judge={latest.run.judge} target={latest.run.forecastTarget} />
            </div>
            <div className="lg:col-span-2">
              <JudgePanel judge={latest.run.judge} />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-mist-50">Three analyst perspectives</h2>
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-mist-600">
                {latest.run.attribution.mode === "ai_generated" ? "scripted prompts, one model" : "rules engine, not agents"}
              </span>
            </div>
            <RoleCards roles={latest.run.roles} />
          </div>

          <Panel title="Evidence behind the verdict" eyebrow="Supporting and opposing">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-signal">
                  Supporting ({latest.run.evidence.filter((item) => item.direction === "positive").length})
                </p>
                <div className="mt-2 space-y-2">
                  {latest.run.evidence.filter((item) => item.direction === "positive").slice(0, 2).map((item) => (
                    <EvidenceCard key={item.id} item={item} />
                  ))}
                  {latest.run.evidence.every((item) => item.direction !== "positive") && (
                    <p className="text-[11px] text-mist-600">No included item supports the positive case.</p>
                  )}
                </div>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-alert">
                  Opposing ({latest.run.evidence.filter((item) => item.direction === "negative").length})
                </p>
                <div className="mt-2 space-y-2">
                  {latest.run.evidence.filter((item) => item.direction === "negative").slice(0, 2).map((item) => (
                    <EvidenceCard key={item.id} item={item} />
                  ))}
                  {latest.run.evidence.every((item) => item.direction !== "negative") && (
                    <p className="text-[11px] text-mist-600">No included item argues against the case.</p>
                  )}
                </div>
              </div>
            </div>
            <Link
              to="/evidence"
              className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-line bg-ink-800 px-2.5 py-1.5 text-[12px] text-mist-100"
            >
              Open the full evidence desk <Icon name="arrow" className="size-3.5" />
            </Link>
          </Panel>

          <GuardPanel guard={latest.run.guard} />

          <Panel title="Limits of this run" eyebrow="Read before you rely on it">
            <ul className="space-y-1.5">
              {latest.run.limitations.map((line) => (
                <li key={line} className="flex gap-2 text-[11px] leading-snug text-mist-400">
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-mist-600" aria-hidden="true" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      ) : (
        <Panel title="No run yet" eyebrow="Step 2">
          <p className="text-[12px] leading-relaxed text-mist-300">
            Choose a scope and press <span className="text-mist-100">Run research</span>. The desk needs no key to run:
            if the NVIDIA provider is not reachable it uses the rules engine and labels the result as simulated
            fallback. {DEMO_ONLY ? "This published build never calls the AI provider." : null}
          </p>
        </Panel>
      )}

      <div id="judge-tools" className="scroll-mt-4">
        <FeedComposer />
      </div>
    </div>
  );
}
