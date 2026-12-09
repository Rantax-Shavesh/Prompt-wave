import type { EventDirection } from "../../types/domain";

/**
 * Demo passages.
 * Every entry is a paraphrase of what a document of this kind would contain.
 * None of it is quoted from a real filing, and no figure, date or name is
 * invented to look like a citation. The UI shows "demo paraphrase" on each one.
 */
export interface DemoExcerpt {
  id: string;
  claimId: string;
  sourceId: string;
  direction: EventDirection;
  passage: string;
}

export const demoExcerpts: DemoExcerpt[] = [
  {
    id: "ev-001",
    claimId: "clm-001",
    sourceId: "src-nse-results",
    direction: "positive",
    passage:
      "Demo paraphrase: the quarterly results page is where the revenue line and its year-on-year comparison would be read. This dataset stores the direction of growth only, not the figures.",
  },
  {
    id: "ev-002",
    claimId: "clm-001",
    sourceId: "src-company-ir-a",
    direction: "positive",
    passage:
      "Demo paraphrase: an issuer investor-relations page would normally repeat the same revenue figures as the exchange filing. No figures are stored here.",
  },
  {
    id: "ev-003",
    claimId: "clm-001",
    sourceId: "src-sector-note-demo",
    direction: "negative",
    passage:
      "Demo paraphrase: a research note warns that the growth came from one segment while the other stayed flat. This is opinion, not a filing, so it carries low weight.",
  },
  {
    id: "ev-004",
    claimId: "clm-002",
    sourceId: "src-nse-filings",
    direction: "positive",
    passage:
      "Demo paraphrase: board approval of a capital expenditure plan would appear as an exchange announcement. No announcement text is reproduced.",
  },
  {
    id: "ev-005",
    claimId: "clm-002",
    sourceId: "src-bse-announcements",
    direction: "positive",
    passage:
      "Demo paraphrase: the second exchange should list the same board approval. Two exchange lists make the claim corroborated, not verified.",
  },
  {
    id: "ev-006",
    claimId: "clm-001",
    sourceId: "src-news-wire-demo",
    direction: "negative",
    passage:
      "Demo paraphrase: a market commentary item says the growth was helped by a one-off item. The item names no filing and is treated as a rumour.",
  },
  {
    id: "ev-007",
    claimId: "clm-003",
    sourceId: "src-news-wire-demo",
    direction: "positive",
    passage:
      "Demo paraphrase: an unverified post claims a large investor is buying. No shareholding filing is attached.",
  },
  {
    id: "ev-008",
    claimId: "clm-004",
    sourceId: "src-sebi-home",
    direction: "negative",
    passage:
      "Demo paraphrase: a regulator action would be listed on the SEBI site with an order reference. No order reference is stored in this dataset.",
  },
  {
    id: "ev-009",
    claimId: "clm-004",
    sourceId: "src-news-wire-demo",
    direction: "negative",
    passage:
      "Demo paraphrase: a news wire item reports an inspection but gives no order number. It is low trust and cannot upgrade the claim.",
  },
  {
    id: "ev-010",
    claimId: "clm-006",
    sourceId: "src-nse-filings",
    direction: "neutral",
    passage:
      "Demo paraphrase: an auditor change is filed as a corporate announcement and would name the outgoing and the incoming auditor. Names are not reproduced.",
  },
  {
    id: "ev-011",
    claimId: "clm-005",
    sourceId: "src-sector-note-demo",
    direction: "negative",
    passage:
      "Demo paraphrase: a research note expects margin expansion next quarter. This is a forecast, not a disclosure, and carries opinion weight only.",
  },
  {
    id: "ev-012",
    claimId: "clm-007",
    sourceId: "src-news-wire-demo",
    direction: "positive",
    passage:
      "Demo paraphrase: a social post says the stock is guaranteed to rise. No filing can support a guarantee, so the guard blocks it.",
  },
  {
    id: "ev-013",
    claimId: "clm-008",
    sourceId: "src-sector-note-demo",
    direction: "neutral",
    passage:
      "Demo paraphrase: a sector note says demand is mixed across segments. One note is context only and supports no company-level conclusion.",
  },
  {
    id: "ev-014",
    claimId: "clm-009",
    sourceId: "src-bse-announcements",
    direction: "positive",
    passage:
      "Demo paraphrase: a results announcement would report deposit growth for the quarter. The dataset records the direction only.",
  },
  {
    id: "ev-015",
    claimId: "clm-009",
    sourceId: "src-nse-filings",
    direction: "positive",
    passage:
      "Demo paraphrase: the second exchange would list the same quarterly results. Two exchange lists support the existence of the disclosure, not its quality.",
  },
];
