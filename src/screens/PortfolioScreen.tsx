import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge, ProvenanceBadge, RiskBadge } from "../components/Badge";
import { Icon } from "../components/Icon";
import { Meter } from "../components/charts";
import { PageHeader } from "../components/PageHeader";
import { Panel, StatTile } from "../components/Panel";
import { Segmented } from "../components/ui";
import { demoCompanies } from "../data/demo/companies";
import { demoPortfolio } from "../data/demo/portfolio";
import { assessPortfolio, stressScenarios, stressTest } from "../portfolio/risk";

const money = (value: number): string =>
  `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value)}`;

export function PortfolioScreen() {
  const assessment = assessPortfolio(demoPortfolio, demoCompanies);
  const [scenarioId, setScenarioId] = useState(stressScenarios[0]!.id);
  const scenario = stressScenarios.find((item) => item.id === scenarioId) ?? stressScenarios[0]!;
  const stress = stressTest(demoPortfolio, demoCompanies, scenario);
  const breaches = assessment.report.checks.filter((check) => check.severity === "breach");
  const warnings = assessment.report.checks.filter((check) => check.severity === "warning");

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Paper portfolio"
        title="Exposure, limits and a stress test"
        description="A simulated portfolio built from seeded demo data. It shows where the risk sits. It never sends an order and it is not a recommendation."
        meta={
          <>
            <ProvenanceBadge provenance="demo" />
            <Badge tone="alert">No broker connected</Badge>
            <Badge tone="neutral">{demoPortfolio.name}</Badge>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <StatTile label="Paper value" value={money(assessment.totalValue)} hint="Demo prices only" />
        <StatTile label="Cash" value={`${assessment.cashPct.toFixed(1)}%`} hint={`Floor ${demoPortfolio.limits.minCashPct}%`} />
        <StatTile
          label="Gross exposure"
          value={`${assessment.report.grossExposurePct.toFixed(1)}%`}
          hint={`Limit ${demoPortfolio.limits.maxGrossExposurePct}%`}
        />
        <StatTile
          label="Limit breaches"
          value={String(breaches.length)}
          hint={warnings.length > 0 ? `${warnings.length} warning(s)` : "No warning state"}
          tone={breaches.length > 0 ? "alert" : warnings.length > 0 ? "caution" : "signal"}
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <Panel title="Risk checks" eyebrow="Configured limits">
          <ul className="space-y-3">
            {assessment.report.checks.map((check) => (
              <li key={check.id}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-medium text-mist-100">{check.label}</p>
                  <RiskBadge severity={check.severity} />
                </div>
                <div className="mt-1.5">
                  <Meter value={check.observedPct} limit={check.limitPct} severity={check.severity} />
                </div>
                <p className="mt-1 text-[11px] leading-snug text-mist-400">
                  {check.detail} <span className="numeric text-mist-600">limit {check.limitPct}%</span>
                </p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Sector exposure" eyebrow="Concentration">
          <ul className="space-y-3">
            {assessment.sectors.map((sector) => (
              <li key={sector.sector}>
                <div className="flex items-baseline justify-between gap-2 text-[12px]">
                  <span className="text-mist-200">{sector.sector}</span>
                  <span className="numeric text-mist-400">
                    {sector.weightPct.toFixed(1)}% <span className="text-mist-600">/ {sector.limitPct}% limit</span>
                  </span>
                </div>
                <div className="mt-1.5">
                  <Meter value={sector.weightPct} limit={sector.limitPct} severity={sector.severity} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-line-soft pt-2.5 text-[11px] leading-snug text-mist-500">
            A warning is shown before a breach. The desk does not round either away.
          </p>
        </Panel>
      </div>

      <Panel title="Positions" eyebrow={`${assessment.positions.length} paper holdings`} flush>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead>
              <tr className="border-y border-line-soft">
                {["Holding", "Qty", "Avg cost", "Last (demo)", "Value", "Weight", "P/L"].map((head, index) => (
                  <th
                    key={head}
                    className={`px-4 py-2 font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-mist-500 ${
                      index >= 1 ? "text-right" : ""
                    } ${index === 0 ? "sm:px-5" : ""}`}
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {assessment.positions.map((position) => (
                <tr key={position.id} className="border-b border-line-soft last:border-0">
                  <td className="px-4 py-2.5 sm:px-5">
                    <p className="text-[12px] font-medium text-mist-100">{position.name}</p>
                    <p className="font-mono text-[9px] uppercase tracking-[0.08em] text-mist-600">
                      {position.ticker} · {position.sector}
                    </p>
                  </td>
                  <td className="numeric px-4 py-2.5 text-right text-[12px] text-mist-300">{position.quantity}</td>
                  <td className="numeric px-4 py-2.5 text-right text-[12px] text-mist-300">{position.averageCost.toFixed(2)}</td>
                  <td className="numeric px-4 py-2.5 text-right text-[12px] text-mist-300">{position.lastPrice.toFixed(2)}</td>
                  <td className="numeric px-4 py-2.5 text-right text-[12px] text-mist-300">{money(position.value)}</td>
                  <td className="numeric px-4 py-2.5 text-right text-[12px] font-medium text-mist-100">{position.weightPct.toFixed(1)}%</td>
                  <td className={`numeric px-4 py-2.5 text-right text-[12px] ${position.unrealisedPct >= 0 ? "text-signal" : "text-alert"}`}>
                    {position.unrealisedPct >= 0 ? "+" : ""}
                    {position.unrealisedPct.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line-soft px-4 py-2.5 text-[11px] leading-snug text-mist-500 sm:px-5">
          Quantities, costs and last prices are invented demo values. They are not quotes and must not value a real
          holding.
        </p>
      </Panel>

      <Panel
        title="Stress test"
        eyebrow="Adverse scenarios"
        action={<Badge tone="info">Simulation</Badge>}
      >
        <Segmented
          label="Stress scenario"
          value={scenario.id}
          onChange={(id) => setScenarioId(id)}
          options={stressScenarios.map((entry) => ({ value: entry.id, label: entry.label }))}
        />
        <p className="mt-2.5 text-[11px] leading-snug text-mist-400">{scenario.detail}</p>

        <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <div className="rounded-lg bg-ink-850 px-3 py-2.5">
            <p className="eyebrow">Stressed value</p>
            <p className="numeric mt-1 text-[16px] font-semibold text-mist-100">{money(stress.stressedValue)}</p>
          </div>
          <div className="rounded-lg bg-ink-850 px-3 py-2.5">
            <p className="eyebrow">Loss</p>
            <p className="numeric mt-1 text-[16px] font-semibold text-alert">{money(stress.lossAmount)}</p>
          </div>
          <div className="rounded-lg bg-ink-850 px-3 py-2.5">
            <p className="eyebrow">Loss %</p>
            <p className="numeric mt-1 text-[16px] font-semibold text-alert">{stress.lossPct.toFixed(1)}%</p>
          </div>
          <div className="rounded-lg bg-ink-850 px-3 py-2.5">
            <p className="eyebrow">Checks after shock</p>
            <p className="numeric mt-1 text-[16px] font-semibold text-mist-100">
              {stress.breaches.length} breach / {stress.warnings.length} warn
            </p>
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          {stress.positions.map((position) => (
            <div key={position.name} className="flex items-center justify-between gap-2 border-b border-line-soft py-1.5 text-[11px] last:border-0">
              <span className="text-mist-400">{position.name}</span>
              <span className="numeric text-mist-300">
                {position.lossPct === 0 ? "no shock" : `${position.lossPct.toFixed(1)}%`} → {money(position.stressedValue)}
              </span>
            </div>
          ))}
        </div>

        {stress.breaches.length > 0 ? (
          <p className="mt-2.5 border-l-2 border-alert/70 pl-2.5 text-[11px] leading-snug text-alert">
            After this shock these limits would still be breached: {stress.breaches.map((check) => check.label).join(", ")}.
          </p>
        ) : (
          <p className="mt-2.5 text-[11px] leading-snug text-mist-400">
            No limit breach after this shock. That is a limit check only, not a safety guarantee.
          </p>
        )}
      </Panel>

      <Panel title="Rules of this simulation" eyebrow="No real money">
        <ul className="grid gap-2 sm:grid-cols-2">
          {[
            "No order is placed, routed, stored at a broker or sent to an exchange.",
            "No position is sized for a real person. There is no account and no personal advice.",
            "Every price is a demo price. A stress result is a teaching example, not a forecast.",
            "A breach is shown as a breach. The desk does not round it away or hide it.",
          ].map((line) => (
            <li key={line} className="flex gap-2 text-[11px] leading-snug text-mist-400">
              <Icon name="shield" className="mt-0.5 size-3.5 shrink-0 text-mist-600" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 border-t border-line-soft pt-2.5 text-[11px] text-mist-500">
          The research desk is not linked to this simulation. A probability is not an order.
        </p>
        <Link to="/research" className="mt-2 inline-flex items-center gap-1 text-[11px] text-info underline decoration-info/30 underline-offset-2">
          Run a research analysis <Icon name="arrow" className="size-3" />
        </Link>
      </Panel>
    </div>
  );
}
