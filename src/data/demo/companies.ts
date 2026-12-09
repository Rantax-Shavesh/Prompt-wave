import type { Company } from "../../types/domain";

/** Demo companies. Names, tickers and sectors are used to shape the interface only. */
export const demoCompanies: Company[] = [
  {
    id: "co-demo-energy",
    name: "Demo Energy Ltd",
    ticker: "DEMOENRG",
    exchange: "NSE",
    sector: "Energy",
    summary:
      "Demo conglomerate used to test multi-segment analysis. No real financial statement is attached.",
    provenance: "demo",
    sourceIds: ["src-nse-results", "src-nse-filings"],
  },
  {
    id: "co-demo-it",
    name: "Demo Software Services Ltd",
    ticker: "DEMOSFT",
    exchange: "NSE",
    sector: "Information Technology",
    summary:
      "Demo IT services firm with export revenue. Used to model currency and deal-win sensitivity.",
    provenance: "demo",
    sourceIds: ["src-nse-filings", "src-company-ir-a"],
  },
  {
    id: "co-demo-bank",
    name: "Demo Bank Ltd",
    ticker: "DEMOBNK",
    exchange: "BSE",
    sector: "Financials",
    summary:
      "Demo private bank. Used to model credit cost and regulator sensitivity in the interface.",
    provenance: "demo",
    sourceIds: ["src-rbi-home", "src-bse-announcements"],
  },
  {
    id: "co-demo-auto",
    name: "Demo Motors Ltd",
    ticker: "DEMOMTR",
    exchange: "NSE",
    sector: "Automobiles",
    summary:
      "Demo auto maker. Used to model volume, input cost and capital expenditure claims.",
    provenance: "demo",
    sourceIds: ["src-nse-results", "src-sector-note-demo"],
  },
];
