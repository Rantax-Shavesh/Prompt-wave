import { PhasePlaceholder } from "../components/PhasePlaceholder";

export function EvidenceScreen() {
  return (
    <PhasePlaceholder
      phase="Phase 3"
      eyebrow="Evidence desk"
      title="Evidence desk"
      description="Every claim in the desk is sorted into supported, partially supported or unsupported, with the reason and the sources behind the verdict."
      planned={[
        "A claim table with status, rationale and linked sources.",
        "A source card with publisher, kind, retrieval date and verification state.",
        "A filter for unsupported claims, so weak material is easy to find.",
        "A checker that refuses to mark a claim supported without a source.",
      ]}
      guards={[
        "An unsupported claim must cite nothing and must explain what is missing.",
        "Demo sources stay marked unverified, even when the publisher is real.",
        "A single low-trust news item never upgrades a claim to supported.",
      ]}
    />
  );
}
