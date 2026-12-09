import { Icon } from "./Icon";

/**
 * The single source of truth for the educational disclaimer.
 * Shown in the shell and repeated on the About screen.
 */
export const disclosureText = {
  short: "Educational research prototype. Not investment advice. No real trades.",
  long: [
    "SENTINEL is an educational research prototype. It helps you study how evidence and probability work in market research.",
    "It is not personalised financial advice and it is not a trading system. It never places, routes or simulates a real order on a market.",
    "The paper portfolio is a simulation. Prices, companies and events in this build are seeded demo data. They are not live quotes and must not be used to value a real holding.",
    "Probability estimates are teaching examples. A stated probability is not a promise and can be wrong.",
  ],
  labels: [
    "Demo data means seeded sample content. No live feed is attached.",
    "AI generated means a language model produced the text. The four analyst roles are scripted prompts on one model, not independent agents.",
    "Simulated fallback means the deterministic rules engine produced the text after the AI provider was unavailable.",
  ],
};

export function DisclosureBanner() {
  return (
    <div className="rounded-lg border border-caution/25 bg-caution/[0.06] px-3 py-2.5">
      <div className="flex items-start gap-2">
        <Icon name="alert" className="mt-0.5 size-4 shrink-0 text-caution" />
        <p className="text-[12px] leading-snug text-mist-300">
          <span className="font-semibold text-caution">Educational prototype.</span> Not investment advice. No
          real trades. Demo data only.
        </p>
      </div>
    </div>
  );
}
