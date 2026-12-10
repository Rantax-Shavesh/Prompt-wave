import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getProviderHealth } from "../ai";
import { judgeScenarios } from "../analysis/scenarios";
import { Badge, ModeBadge, ProvenanceBadge } from "../components/Badge";
import { DisclosureBanner } from "../components/DisclosureBanner";
import { Icon } from "../components/Icon";
import { PageHeader } from "../components/PageHeader";
import { Panel, StatTile } from "../components/Panel";
import { demoDatasetMeta, inspectDemoDataset } from "../data/demo";
import { DEMO_ONLY } from "../config";
import { useResearch } from "../state/ResearchStore";

type ProviderState = "checking" | "configured" | "unavailable";

const steps = [
  { title: "Pick a scope", detail: "Company, dated event or the whole demo market." },
  { title: "Read the evidence", detail: "Counted, reduced or refused, with a reason for each." },
  { title: "Compare three views", detail: "Bull, bear and skeptic, each with its own job." },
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
    provider === "checking" ? "Checking…" : provider === "configured" ? "Configured" : "Not connected";

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Phase 2 · Judge-ready build"
        title="Evidence first. Forecasts last."
        description="SENTINEL studies seeded demo companies with traceable evidence, three analyst views and one judge. Refused material is shown with the reason it was refused."
        meta={
          <>
            <ProvenanceBadge provenance="demo" />
            <Badge tone="info">Full workflow live</Badge>
            {DEMO_ONLY ? <Badge tone="caution">Deterministic demo build</Badge> : null}
            <Badge tone="neutral">No live market feed</Badge>
          </>
        }
      />

      <DisclosureBanner />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Data mode" value="Demo" hint="Seeded, unverified" tone="caution" />
        <StatTile
          label="AI provider"
          value={providerLabel}
          hint={DEMO_ONLY ? "Not called in this build" : "NVIDIA NIM, server-side key"}
          tone={provider === "unavailable" ? "caution" : "default"}
        />
        <StatTile
          label="Last run"
          value={latest ? `${Math.round(latest.run.judge.probability * 100)}%` : "None"}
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

      <div className="grid gap-4 lg:grid-cols-5">
        <Panel title="Start a research run" eyebrow="Step 1 of 4" className="lg:col-span-3">
          <p className="text-[13px] leading-relaxed text-mist-300">
            Choose a company or an event, then run the desk. You get supporting and opposing evidence, three analyst
            views, a judge verdict, an explicit probability and a plain-language explanation.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {steps.map((step, index) => (
              <div key={step.title} className="rounded-md border border-line-soft bg-ink-850/60 px-2.5 py-2">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-signal/80">Step {index + 1}</p>
                <p className="mt-0.5 text-[12px] font-medium text-mist-100">{step.title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-mist-500">{step.detail}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Link
              to="/research"
              className="inline-flex items-center gap-2 rounded-md border border-signal/40 bg-signal/15 px-3 py-2 text-[13px] font-semibold text-signal"
            >
              <Icon name="spark" className="size-4" /> Open the research desk
            </Link>
            <Link
              to="/market"
              className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-[12px] text-mist-300"
            >
              Browse events
            </Link>
          </div>

          {latest && (
            <div className="mt-3 rounded-md border border-line bg-ink-850/60 px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <ModeBadge mode={latest.run.attribution.mode} model={latest.run.attribution.model} />
                <Badge tone="neutral">{latest.run.scope.companyName}</Badge>
                <span className="numeric ml-auto text-lg font-semibold text-signal">
                  {Math.round(latest.run.judge.probability * 100)}%
                </span>
              </div>
              <p className="mt-1 text-[12px] leading-snug text-mist-300">{latest.run.judge.conclusion}</p>
              <Link to="/research" className="mt-1 inline-flex items-center gap-1 text-[11px] text-info underline">
                Open the full run <Icon name="arrow" className="size-3" />
              </Link>
            </div>
          )}
        </Panel>

        <Panel title="Provider stack" eyebrow="Server-side only" className="lg:col-span-2">
          <ol className="space-y-3">
            <li className="flex gap-2.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded border border-info/40 bg-info/10">
                <Icon name="spark" className="size-3 text-info" />
              </span>
              <div>
                <p className="text-[13px] font-medium text-mist-100">NVIDIA NIM · 4 calls</p>
                <p className="text-[11px] leading-snug text-mist-500">
                  Bull, bear, skeptic, then judge. The key stays on the server.
                </p>
              </div>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded border border-caution/40 bg-caution/10">
                <Icon name="shield" className="size-3 text-caution" />
              </span>
              <div>
                <p className="text-[13px] font-medium text-mist-100">Deterministic fallback</p>
                <p className="text-[11px] leading-snug text-mist-500">
                  Rule engine runs when a call fails. Output is labelled simulated.
                </p>
              </div>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded border border-alert/40 bg-alert/10">
                <Icon name="shield" className="size-3 text-alert" />
              </span>
              <div>
                <p className="text-[13px] font-medium text-mist-100">Manipulation guard</p>
                <p className="text-[11px] leading-snug text-mist-500">
                  Untrusted text is fenced, scanned and can be quarantined.
                </p>
              </div>
            </li>
          </ol>
        </Panel>
      </div>

      <Panel title="Judge test cases" eyebrow="Reproducible" action={<Badge tone="info">3</Badge>}>
        <ul className="divide-y divide-line-soft">
          {judgeScenarios.map((scenario) => (
            <li key={scenario.id} className="py-2.5 first:pt-0 last:pb-0">
              <p className="text-[13px] font-medium text-mist-100">{scenario.label}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-mist-500">{scenario.expectation}</p>
            </li>
          ))}
        </ul>
        <Link
          to="/research#judge-tools"
          className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-signal/40 bg-signal/10 px-2.5 py-1.5 text-[12px] text-signal"
        >
          Run a test case <Icon name="arrow" className="size-3.5" />
        </Link>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Seeded dataset"
          eyebrow="Inventory"
          action={
            <Badge tone={dataset.ok ? "signal" : "alert"}>
              {dataset.ok ? "Schema valid" : `${dataset.issueCount} issues`}
            </Badge>
          }
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(
              [
                ["Sources", dataset.counts.sources],
                ["Companies", dataset.counts.companies],
                ["Events", dataset.counts.events],
                ["Claims", dataset.counts.claims],
                ["Positions", dataset.counts.positions],
                ["Dataset", demoDatasetMeta.version],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="rounded-md border border-line-soft bg-ink-850/60 px-2.5 py-2">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-mist-500">{label}</p>
                <p className="numeric mt-0.5 text-sm font-semibold text-mist-100">{value}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-mist-500">{demoDatasetMeta.note}</p>
          <Link to="/evidence" className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-info underline">
            Evidence contract <Icon name="arrow" className="size-3" />
          </Link>
        </Panel>

        <Panel title="Delivery status" eyebrow="Phase 1">
          <ul className="divide-y divide-line-soft">
            {[
              { phase: "0", name: "Foundation", detail: "Shell, types, demo data, provider layer", done: true },
              { phase: "1", name: "Research workflow", detail: "Roles, judge, evidence, guard, portfolio", done: true },
              { phase: "2", name: "Live data adapter", detail: "Needs an approved data source and key", done: false },
              { phase: "3", name: "Accounts and storage", detail: "Not required for this prototype", done: false },
            ].map((item) => (
              <li key={item.phase} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <span
                  className={`numeric grid size-6 shrink-0 place-items-center rounded border font-mono text-[10px] ${
                    item.done ? "border-signal/40 bg-signal/10 text-signal" : "border-line text-mist-500"
                  }`}
                >
                  {item.phase}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-mist-100">{item.name}</p>
                  <p className="text-[11px] text-mist-500">{item.detail}</p>
                </div>
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-mist-600">
                  {item.done ? "done" : "planned"}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
