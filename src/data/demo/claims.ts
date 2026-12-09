import type { Claim } from "../../types/domain";

/**
 * Demo claims. Status values show all three Evidence Desk outcomes.
 * An unsupported claim cites nothing and says what evidence is missing.
 */
export const demoClaims: Claim[] = [
  {
    id: "clm-001",
    text: "Recent quarterly revenue grew at a double-digit rate year on year.",
    status: "partially_supported",
    sourceIds: ["src-nse-results", "src-company-ir-a"],
    rationale:
      "A results page and an issuer page can support the direction of growth, but this demo dataset holds no audited figures, so the exact rate stays unconfirmed.",
  },
  {
    id: "clm-002",
    text: "The board approved a capital expenditure plan for the next financial year.",
    status: "supported",
    sourceIds: ["src-nse-filings", "src-bse-announcements"],
    rationale:
      "Two exchange announcement sources cover board approvals. For a live build, SENTINEL would read the exact filing text and record the filing date.",
  },
  {
    id: "clm-003",
    text: "A large institutional investor has been steadily buying the stock.",
    status: "unsupported",
    sourceIds: [],
    rationale:
      "Shareholding patterns are published quarterly, and no independent filing supports this claim. SENTINEL marks it unsupported.",
  },
  {
    id: "clm-004",
    text: "The regulator opened a routine inspection of the sector.",
    status: "partially_supported",
    sourceIds: ["src-sebi-home", "src-news-wire-demo"],
    rationale:
      "The regulator site can confirm an action exists, but the demo news item is low trust and names no order number, so the claim stays partial.",
  },
  {
    id: "clm-005",
    text: "Margins will expand next quarter.",
    status: "unsupported",
    sourceIds: [],
    rationale:
      "This is a forward-looking statement. No filing supports it and the rationale is unverified. SENTINEL treats it as a forecast, not a fact.",
  },
  {
    id: "clm-006",
    text: "The company disclosed a change in its auditor.",
    status: "supported",
    sourceIds: ["src-nse-filings"],
    rationale:
      "Auditor changes are listed as exchange announcements. One exchange filing is enough to support the existence of the disclosure.",
  },
  {
    id: "clm-007",
    text: "The stock is guaranteed to rise after the results.",
    status: "unsupported",
    sourceIds: [],
    rationale:
      "No independent or verifiable source can support a guarantee of price movement. SENTINEL blocks this claim and shows the manipulation pattern.",
  },
  {
    id: "clm-008",
    text: "Industry demand in the sector is mixed across segments.",
    status: "partially_supported",
    sourceIds: ["src-sector-note-demo"],
    rationale:
      "A single demo research note gives context only. One low-trust note is not enough for a supported verdict.",
  },
  {
    id: "clm-009",
    text: "Deposit growth stayed broadly stable through the last quarter.",
    status: "supported",
    sourceIds: ["src-bse-announcements", "src-nse-filings"],
    rationale:
      "Two exchange announcement lists would carry the same quarterly results. The direction is supported; the exact rate is not stored in this dataset.",
  },
];
