import { PhasePlaceholder } from "../components/PhasePlaceholder";

export function MarketScreen() {
  return (
    <PhasePlaceholder
      phase="Phase 1"
      eyebrow="Market intelligence"
      title="Market intelligence"
      description="Company context, dated market events and research notes, each item tied to a source you can open."
      planned={[
        "Company cards with sector, exchange and a one-line context note.",
        "A dated event timeline with direction and linked claims.",
        "A source drawer that shows publisher, retrieval date and verification state.",
        "Clear separation between seeded demo items and any live item.",
      ]}
      guards={[
        "No figure is shown without a source or a demo label.",
        "No live price appears unless the retrieval time is stored and shown.",
        "News items stay low trust until a primary filing confirms them.",
      ]}
    />
  );
}
