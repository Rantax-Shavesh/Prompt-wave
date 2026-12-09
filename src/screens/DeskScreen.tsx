import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getProviderHealth } from "../ai";
import { Badge, ProvenanceBadge } from "../components/Badge";
import { DisclosureBanner } from "../components/DisclosureBanner";
import { Icon } from "../components/Icon";
import { PageHeader } from "../components/PageHeader";
import { Panel, StatTile } from "../components/Panel";
import { demoDatasetMeta, inspectDemoDataset } from "../data/demo";

type ProviderState = "checking" | "configured" | "unavailable";

const roadmap = [
  { phase: "0", name: "Foundation", detail: "Shell, data contracts, provider layer", status: "done" },
  { phase: "1", name: "Market intelligence", detail: "Events, companies, news and research", status: "next" },
  { phase: "2", name: "Debate & forecast", detail: "Four roles, explicit probability", status: "planned" },
  { phase: "3", name: "Evidence desk", detail: "Claims tied to sources", status: "planned" },
  { phase: "4", name: "Manipulation guard", detail: "Untrusted text and injection checks", status: "planned" },
  { phase: "5", name: "Paper portfolio", detail: "Simulated risk limits", status: "planned" },
  { phase: "6", name: "Explainability", detail: "Traceable reasoning on screen", status: "planned" },
];

export function DeskScreen() {
  const [provider, setProvider] = useState<ProviderState>("checking");
  const dataset = inspectDemoDataset();

  useEffect(() => {
    let active = true;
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
    provider === "checking" ? "Checking…" : provider === "configured" ? "Configured" : "Not reachable";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Phase 0 · Foundation"
        title="Evidence first. Forecasts last."
        description="SENTINEL studies Indian listed companies with traceable evidence, explicit probabilities and a clear split between what is known and what is assumed."
        meta={
          <>
            <ProvenanceBadge provenance="demo" />
            <Badge tone="signal">Deterministic fallback ready</Badge>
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
          hint="NVIDIA NIM, server-side key"
          tone={provider === "unavailable" ? "caution" : "default"}
        />
        <StatTile label="Fallback" value="Rules" hint="No network, no cost" tone="signal" />
        <StatTile label="Build" value="Phase 0" hint="Foundation only" />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Panel
          title="Seeded dataset"
          eyebrow="Inventory"
          className="lg:col-span-3"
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
                ["Paper positions", dataset.counts.positions],
                ["Dataset", demoDatasetMeta.version],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="rounded-md border border-line-soft bg-ink-850/60 px-2.5 py-2">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-mist-500">{label}</p>
                <p className="numeric mt-0.5 text-sm font-semibold text-mist-100">{value}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-mist-500">{demoDatasetMeta.note}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              to="/evidence"
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-ink-800 px-2.5 py-1.5 text-[12px] text-mist-100"
            >
              Evidence contract <Icon name="arrow" className="size-3.5" />
            </Link>
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-[12px] text-mist-300"
            >
              How labelling works
            </Link>
          </div>
        </Panel>

        <Panel title="Provider stack" eyebrow="Server-side only" className="lg:col-span-2">
          <ol className="space-y-3">
            <li className="flex gap-2.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded border border-info/40 bg-info/10">
                <Icon name="spark" className="size-3 text-info" />
              </span>
              <div>
                <p className="text-[13px] font-medium text-mist-100">NVIDIA NIM</p>
                <p className="text-[11px] leading-snug text-mist-500">
                  Browser calls our endpoint. The key stays on the server.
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
                  Rule engine runs when the provider fails. Output is labelled simulated.
                </p>
              </div>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded border border-line bg-ink-800">
                <Icon name="alert" className="size-3 text-mist-300" />
              </span>
              <div>
                <p className="text-[13px] font-medium text-mist-100">Error boundary</p>
                <p className="text-[11px] leading-snug text-mist-500">
                  A provider timeout never blanks the desk.
                </p>
              </div>
            </li>
          </ol>
        </Panel>
      </div>

      <Panel title="Delivery plan" eyebrow="Roadmap" action={<Badge tone="neutral">Phase 0 of 6</Badge>}>
        <ul className="divide-y divide-line-soft">
          {roadmap.map((item) => (
            <li key={item.phase} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <span
                className={`numeric grid size-6 shrink-0 place-items-center rounded border font-mono text-[10px] ${
                  item.status === "done"
                    ? "border-signal/40 bg-signal/10 text-signal"
                    : item.status === "next"
                      ? "border-info/40 bg-info/10 text-info"
                      : "border-line text-mist-500"
                }`}
              >
                {item.phase}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-mist-100">{item.name}</p>
                <p className="text-[11px] text-mist-500">{item.detail}</p>
              </div>
              <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-mist-600">{item.status}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
