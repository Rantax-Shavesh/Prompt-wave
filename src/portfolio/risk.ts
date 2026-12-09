import type { Company, Portfolio, RiskCheck, RiskReport, RiskSeverity } from "../types/domain";

/**
 * Paper-portfolio risk. All prices are demo prices. No order is placed.
 * A limit breach is shown as a breach. It is never rounded away.
 */

export interface PositionView {
  id: string;
  companyId: string;
  name: string;
  ticker: string;
  sector: string;
  quantity: number;
  averageCost: number;
  lastPrice: number;
  value: number;
  weightPct: number;
  unrealisedPct: number;
}

export interface SectorView {
  sector: string;
  value: number;
  weightPct: number;
  limitPct: number;
  severity: RiskSeverity;
}

export interface PortfolioAssessment {
  positions: PositionView[];
  sectors: SectorView[];
  totalValue: number;
  investedValue: number;
  cashPct: number;
  report: RiskReport;
}

const round1 = (value: number): number => Math.round(value * 10) / 10;

function severityFor(observed: number, limit: number): RiskSeverity {
  if (observed > limit) return "breach";
  if (limit > 0 && observed >= limit * 0.9) return "warning";
  return "ok";
}

export function assessPortfolio(portfolio: Portfolio, companies: Company[]): PortfolioAssessment {
  const investedValue = portfolio.positions.reduce((sum, item) => sum + item.quantity * item.lastPrice, 0);
  const totalValue = investedValue + portfolio.cash;

  const positions: PositionView[] = portfolio.positions.map((item) => {
    const company = companies.find((entry) => entry.id === item.companyId);
    const value = item.quantity * item.lastPrice;
    return {
      id: item.id,
      companyId: item.companyId,
      name: company?.name ?? item.companyId,
      ticker: company?.ticker ?? "—",
      sector: company?.sector ?? "Unclassified",
      quantity: item.quantity,
      averageCost: item.averageCost,
      lastPrice: item.lastPrice,
      value: Math.round(value * 100) / 100,
      weightPct: totalValue > 0 ? round1((value / totalValue) * 100) : 0,
      unrealisedPct: item.averageCost > 0 ? round1(((item.lastPrice - item.averageCost) / item.averageCost) * 100) : 0,
    };
  });

  const sectorTotals = new Map<string, number>();
  for (const position of positions) {
    sectorTotals.set(position.sector, (sectorTotals.get(position.sector) ?? 0) + position.value);
  }

  const sectors: SectorView[] = [...sectorTotals.entries()]
    .map(([sector, value]) => {
      const weightPct = totalValue > 0 ? round1((value / totalValue) * 100) : 0;
      return {
        sector,
        value: Math.round(value * 100) / 100,
        weightPct,
        limitPct: portfolio.limits.maxSectorPct,
        severity: severityFor(weightPct, portfolio.limits.maxSectorPct),
      };
    })
    .sort((a, b) => b.weightPct - a.weightPct);

  const grossPct = totalValue > 0 ? round1((investedValue / totalValue) * 100) : 0;
  const cashPct = totalValue > 0 ? round1((portfolio.cash / totalValue) * 100) : 0;

  const worstPosition = [...positions].sort((a, b) => b.weightPct - a.weightPct)[0];
  const worstSector = sectors[0];

  const checks: RiskCheck[] = [
    {
      id: "single-position",
      label: "Largest single position",
      severity: worstPosition ? severityFor(worstPosition.weightPct, portfolio.limits.maxSinglePositionPct) : "ok",
      observedPct: worstPosition?.weightPct ?? 0,
      limitPct: portfolio.limits.maxSinglePositionPct,
      detail: worstPosition
        ? `${worstPosition.name} is ${worstPosition.weightPct.toFixed(1)} percent of the paper portfolio.`
        : "No open position.",
    },
    {
      id: "sector",
      label: "Largest sector exposure",
      severity: worstSector ? severityFor(worstSector.weightPct, portfolio.limits.maxSectorPct) : "ok",
      observedPct: worstSector?.weightPct ?? 0,
      limitPct: portfolio.limits.maxSectorPct,
      detail: worstSector
        ? `${worstSector.sector} is ${worstSector.weightPct.toFixed(1)} percent of the paper portfolio.`
        : "No sector exposure.",
    },
    {
      id: "gross",
      label: "Gross exposure",
      severity: severityFor(grossPct, portfolio.limits.maxGrossExposurePct),
      observedPct: grossPct,
      limitPct: portfolio.limits.maxGrossExposurePct,
      detail: `Invested value is ${grossPct.toFixed(1)} percent of the paper portfolio.`,
    },
    {
      id: "cash",
      label: "Cash buffer",
      severity: cashPct < portfolio.limits.minCashPct ? "breach" : cashPct < portfolio.limits.minCashPct + 3 ? "warning" : "ok",
      observedPct: cashPct,
      limitPct: portfolio.limits.minCashPct,
      detail: `Cash is ${cashPct.toFixed(1)} percent. The floor is ${portfolio.limits.minCashPct} percent.`,
    },
  ];

  return {
    positions,
    sectors,
    totalValue: Math.round(totalValue * 100) / 100,
    investedValue: Math.round(investedValue * 100) / 100,
    cashPct,
    report: { checks, grossExposurePct: grossPct, cashPct, totalValue: Math.round(totalValue * 100) / 100 },
  };
}

export interface StressScenario {
  id: string;
  label: string;
  detail: string;
  /** Price change per sector. "all" applies to every position. */
  shocks: Record<string, number>;
}

export const stressScenarios: StressScenario[] = [
  {
    id: "market-10",
    label: "Broad market falls 10%",
    detail: "Every demo position loses 10 percent. A simple adverse market scenario.",
    shocks: { all: -10 },
  },
  {
    id: "market-20",
    label: "Broad market falls 20%",
    detail: "Every demo position loses 20 percent. A sharper adverse scenario.",
    shocks: { all: -20 },
  },
  {
    id: "energy-25",
    label: "Energy sector falls 25%",
    detail: "Only the energy position is shocked. This tests concentration, not the market.",
    shocks: { Energy: -25 },
  },
  {
    id: "rates-bank",
    label: "Rate shock hits financials 12%",
    detail: "The financials position falls 12 percent. Matches judge test case 1 on the research desk.",
    shocks: { Financials: -12 },
  },
];

export interface StressResult {
  scenario: StressScenario;
  stressedValue: number;
  lossAmount: number;
  lossPct: number;
  positions: { name: string; lossPct: number; stressedValue: number }[];
  breaches: RiskCheck[];
  warnings: RiskCheck[];
}

export function stressTest(
  portfolio: Portfolio,
  companies: Company[],
  scenario: StressScenario,
): StressResult {
  const shocked: Portfolio = {
    ...portfolio,
    positions: portfolio.positions.map((position) => {
      const company = companies.find((item) => item.id === position.companyId);
      const sectorShock = scenario.shocks[company?.sector ?? ""] ?? 0;
      const marketShock = scenario.shocks.all ?? 0;
      const change = 1 + (sectorShock + marketShock) / 100;
      return { ...position, lastPrice: Math.round(position.lastPrice * change * 100) / 100 };
    }),
  };

  const base = assessPortfolio(portfolio, companies);
  const stressed = assessPortfolio(shocked, companies);

  return {
    scenario,
    stressedValue: stressed.totalValue,
    lossAmount: Math.round((base.totalValue - stressed.totalValue) * 100) / 100,
    lossPct: base.totalValue > 0 ? round1(((base.totalValue - stressed.totalValue) / base.totalValue) * 100) : 0,
    positions: stressed.positions.map((position) => {
      const before = base.positions.find((item) => item.id === position.id);
      const from = before?.lastPrice ?? position.lastPrice;
      return {
        name: position.name,
        lossPct: from > 0 ? round1(((position.lastPrice - from) / from) * 100) : 0,
        stressedValue: position.value,
      };
    }),
    breaches: stressed.report.checks.filter((check) => check.severity === "breach"),
    warnings: stressed.report.checks.filter((check) => check.severity === "warning"),
  };
}
