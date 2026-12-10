import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getProviderHealth } from "../ai";
import { judgeScenarios } from "../analysis/scenarios";
import { Badge, ModeBadge, ProvenanceBadge } from "../components/Badge";
import { DisclosureBanner } from "../components/DisclosureBanner";
import { Icon } from "../components/Icon";
import { LiveSourcesPanel } from "../components/LiveSourcesPanel";
import { PageHeader } from "../components/PageHeader";
import { Panel, StatTile } from "../components/Panel";
import { demoDatasetMeta, inspectDemoDataset } from "../data/demo";
import { useResearch } from "../state/ResearchStore";
import { DEMO_ONLY } from "../config";

type ProviderState = "checking" | "configured" | "unavailable";

const steps = [
  { title: "Pick a scope", detail: "A company, a dated event or the whole demo market." },
  { title: "Scan the evidence", detail: "Counted, reduced or refused, with a reason for each." },
  { title: "Compare three views", detail: "Bull, bear and skeptic, each with a different job." },
  { title: "Read the judge", detail: "One probability, a horizon, a confidence band and plain words." },
];

export function DeskScreen() {
  const [provider, setProvider] = useState<ProviderState>("checking");
  const dataset = inspectDemoDataset();
  const { latest } = useResearch();

  useEffect(() => {
    let active = true;
    if (DEMO_ONLY) {
      setProvider("unavailable");
      return () => {
        active = false;
      };
    }
    getProviderHealth()
      .then((health) => {
        if (active) setProvider(health.configured ? "configured" : "unavailable");
      })
      .catch(() => {
        if (active) setProvider("unavailable");
      });
    return () => {
      active = false;
    };
  }, []);

  const providerLabel =
    provider === "checking" ? "Checking…" : provider === "configured" ? "Key present" : "Not connected";
  const judge = latest?.run.judge;
  const tone = judge?.verdict === "negative" ? "text-alert" : judge?.verdict === "positive" ? "text-signal" : "text-caution";

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Workspace"
        title="Evidence first. Forecasts last."
        description="A research and evidence desk for Indian listed companies. Four stages, one visible trail, and a written reason whenever material is refused."
        meta={
          <>
            <ProvenanceBadge provenance="demo" />
            <Badge tone="signal">Research workflow live</Badge>
            {DEMO_ONLY ? <Badge tone="caution">Deterministic build</Badge> : null}
            <Badge tone="neutral">No live prices</Badge>
          </>
        }
        actions={
          <Link
            to="/research"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-mist-50 px-4 text-[13px] font-medium text-ink-950 hover:bg-white"
          >
            <Icon name="spark" className="size-4" /> Run research
          </Link>
        }
      />

      <DisclosureBanner />

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="rounded-xl border border-line-soft bg-ink-900">
          <div className="flex items-center justify-between gap-3 px-4 pt-3.5">
            <p className="eyebrow">{latest ? "Latest run" : "Start here"}</p>
            {latest && <ModeBadge mode={latest.run.attribution.mode} model={latest.run.attribution.model} />}
          </div>

          {latest && judge ? (
            <div className="px-4 pb-4 pt-2">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[13px] font-medium text-mist-300">{latest.run.scope.companyName}</p>
                  <div className="mt-1 flex items-end gap-2.5">
                    <p className={`font-display numeric text-[46px] leading-none ${tone}`}>{Math.round(judge.probability * 100)}%</p>
                    <span className="pb-1">
                      <Badge tone={judge.verdict === "positive" ? "signal" : judge.verdict === "negative" ? "alert" : "caution"}>
                        {judge.verdict}
                      </Badge>
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-mist-500">
                    Chance the positive case holds · {judge.horizonDays} days · {judge.confidence} confidence
                  </p>
                </div>
                <Link to="/research" className="inline-flex items-center gap-1 text-[12px] font-medium text-signal hover:text-mist-50">
                  Open the run <Icon name="arrow" className="size-3.5" />
                </Link>
              </div>
              <p className="mt-2.5 border-t border-line-soft pt-2.5 text-[12px] leading-relaxed text-mist-300">{judge.conclusion}</p>
            </div>
          ) : (
            <div className="px-4 pb-4 pt-2">
              <p className="text-[13px] leading-relaxed text-mist-300">
                No run in this session. Choose a company, ask a question and the desk will show the evidence it used,
                the evidence it refused, three analyst views and one probability.
              </p>
              <Link to="/research" className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-signal hover:text-mist-50">
                Open the research desk <Icon name="arrow" className="size-3.5" />
              </Link>
            </div>
          )}
        </section>

        <Panel title="How a run is made" eyebrow="Four stages" className="bg-ink-900">
          <ol className="space-y-2.5">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-2.5">
                <span className="numeric mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-line font-mono text-[9px] text-mist-500">
                  {index + 1}
                </span>
                <div>
                  <p className="text-[12px] font-medium text-mist-100">{step.title}</p>
                  <p className="text-[11px] leading-snug text-mist-500">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <StatTile label="Data mode" value="Demo" hint="Seeded, unverified" tone="caution" />
        <StatTile
          label="AI provider"
          value={providerLabel}
          hint={DEMO_ONLY ? "Not called in this build" : "NVIDIA NIM · a call can still fail"}
          tone={provider === "unavailable" ? "caution" : "default"}
        />
        <StatTile
          label="Last run"
          value={latest && judge ? `${Math.round(judge.probability * 100)}%` : "None"}
          hint={latest ? latest.run.scope.companyName : "No run in this session"}
          tone={latest ? "signal" : "default"}
        />
        <StatTile
          label="Refused / blocked"
          value={latest ? `${latest.run.totals.excluded} / ${latest.run.guard.blocked.length}` : "—"}
          hint="Evidence and documents"
          tone={latest && latest.run.guard.blocked.length > 0 ? "alert" : "default"}
        />
      </div>

      <LiveSourcesPanel compact />

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Judge test cases" eyebrow="Reproducible" action={<Badge tone="info">3</Badge>}>
          <ol className="divide-y divide-line-soft">
            {judgeScenarios.map((scenario) => (
              <li key={scenario.id} className="py-2.5 first:pt-0 last:pb-0">
                <p className="text-[12px] font-medium text-mist-100">{scenario.label.replace(/^\d+ · /, "")}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-mist-500">{scenario.expectation}</p>
              </li>
            ))}
          </ol>
          <Link
            to="/research#judge-tools"
            className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-signal hover:text-mist-50"
          >
            Run a test case <Icon name="arrow" className="size-3.5" />
          </Link>
        </Panel>

        <Panel
          title="Seeded dataset"
          eyebrow="Inventory"
          action={
            <Badge tone={dataset.ok ? "signal" : "alert"}>
              {dataset.ok ? "Schema valid" : `${dataset.issueCount} issues`}
            </Badge>
          }
        >
          <div className="grid grid-cols-3 gap-x-3 gap-y-2">
            {(
              [
                ["Sources", dataset.counts.sources],
                ["Companies", dataset.counts.companies],
                ["Events", dataset.counts.events],
                ["Claims", dataset.counts.claims],
                ["Positions", dataset.counts.positions],
                ["Version", demoDatasetMeta.version],
              ] as const
            ).map(([label, value]) => (
              <div key={label}>
                <p className="eyebrow">{label}</p>
                <p className="numeric mt-1 text-[14px] font-semibold text-mist-100">{value}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 border-t border-line-soft pt-2.5 text-[11px] leading-relaxed text-mist-500">
            {demoDatasetMeta.note}
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link to="/evidence" className="text-[11px] text-info underline decoration-info/30 underline-offset-2">
              Evidence contract
            </Link>
            <Link to="/about" className="text-[11px] text-info underline decoration-info/30 underline-offset-2">
              Label legend
            </Link>
          </div>
        </Panel>
      </div>

      <Panel title="Build status" eyebrow="Phases">
        <ul className="divide-y divide-line-soft">
          {[
            { phase: "0", name: "Foundation", detail: "Shell, types, demo data, provider layer", done: true },
            { phase: "1", name: "Research workflow", detail: "Roles, judge, evidence, guard, portfolio", done: true },
            { phase: "2", name: "Deployment and judge docs", detail: "Static demo build, tests, screenshots", done: true },
            { phase: "3", name: "Visual system and external feeds", detail: "Evidence desk console, official RSS context", done: true },
            { phase: "4", name: "Live prices and filings", detail: "Needs a licensed market-data source", done: false },
          ].map((item) => (
            <li key={item.phase} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <span
                className={`numeric grid size-5 shrink-0 place-items-center rounded-full border font-mono text-[9px] ${
                  item.done ? "border-signal/40 text-signal" : "border-line text-mist-600"
                }`}
              >
                {item.phase}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-medium text-mist-100">{item.name}</p>
                <p className="text-[11px] text-mist-500">{item.detail}</p>
              </div>
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-mist-600">
                {item.done ? "done" : "planned"}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
