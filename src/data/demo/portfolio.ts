import type { Portfolio } from "../../types/domain";

/** Demo paper portfolio. All prices are invented. No order is ever sent anywhere. */
export const demoPortfolio: Portfolio = {
  id: "pf-demo-001",
  name: "Demo paper portfolio",
  cash: 412_500,
  positions: [
    {
      id: "pos-001",
      companyId: "co-demo-energy",
      quantity: 120,
      averageCost: 2480,
      lastPrice: 2612.4,
      provenance: "demo",
    },
    {
      id: "pos-002",
      companyId: "co-demo-it",
      quantity: 90,
      averageCost: 1590,
      lastPrice: 1482.75,
      provenance: "demo",
    },
    {
      id: "pos-003",
      companyId: "co-demo-bank",
      quantity: 260,
      averageCost: 712,
      lastPrice: 748.2,
      provenance: "demo",
    },
  ],
  limits: {
    maxSinglePositionPct: 25,
    maxSectorPct: 40,
    maxGrossExposurePct: 90,
    minCashPct: 10,
  },
  provenance: "demo",
};
