import { PhasePlaceholder } from "../components/PhasePlaceholder";

export function DebateScreen() {
  return (
    <PhasePlaceholder
      phase="Phase 2"
      eyebrow="Debate & forecast"
      title="Multi-perspective debate and forecast"
      description="Bull, Bear, Base case and Skeptic roles examine one question over the same evidence set, with an explicit probability and a stated confidence."
      planned={[
        "One question box, scoped to a company or to the whole market.",
        "Four role panels built from the same evidence set, with evidence references.",
        "An explicit probability, a confidence band and a stated horizon.",
        "A 'what would change this view' list for every forecast.",
        "A visible label for AI generated versus simulated fallback output.",
      ]}
      guards={[
        "The four roles are scripted prompts on one model. They are never described as independent agents.",
        "A forecast without a base rate shows 'no base rate' instead of a hidden guess.",
        "Every panel states its limitations under the text.",
      ]}
    />
  );
}
