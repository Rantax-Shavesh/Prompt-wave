import { PhasePlaceholder } from "../components/PhasePlaceholder";

export function PortfolioScreen() {
  return (
    <PhasePlaceholder
      phase="Phase 5"
      eyebrow="Paper portfolio"
      title="Paper portfolio"
      description="A simulated portfolio with exposure limits and risk checks. It records decisions and never sends an order."
      planned={[
        "Simulated positions with quantity, average cost and a demo last price.",
        "Exposure, concentration, sector and cash checks against stated limits.",
        "A performance line built only from demo prices.",
        "A risk panel that lists each breach and each warning.",
      ]}
      guards={[
        "No order is ever placed, routed or sent to a broker.",
        "Every price carries the demo label and the retrieval date.",
        "A limit breach is shown, never hidden or rounded away.",
      ]}
    />
  );
}
