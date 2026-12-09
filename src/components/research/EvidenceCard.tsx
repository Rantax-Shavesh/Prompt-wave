import type { EvidenceItem } from "../../types/research";
import { Badge } from "../Badge";

const tierTone = (tier: EvidenceItem["trustTier"]) =>
  tier === "verified" || tier === "corroborated"
    ? ("signal" as const)
    : tier === "opinion"
      ? ("caution" as const)
      : tier === "blocked" || tier === "rumour"
        ? ("alert" as const)
        : ("neutral" as const);

/**
 * One evidence row. Shows the source, the passage, the verification state and
 * the reason the item was included or refused. Demo passages say so in words.
 */
export function EvidenceCard({ item }: { item: EvidenceItem }) {
  return (
    <article className={`rounded-lg border ${item.included ? "border-line bg-ink-900/70" : "border-alert/25 bg-alert/[0.03]"} p-3`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={tierTone(item.trustTier)}>{item.trustTier}</Badge>
        <Badge tone={item.label === "demo" ? "caution" : "info"}>
          {item.label === "demo" ? "Demo" : item.label === "user_unverified" ? "Judge submitted" : item.label}
        </Badge>
        <Badge tone="neutral">{item.verification === "verified" ? "verified source" : "unverified"}</Badge>
        <span className="ml-auto font-mono text-[9px] uppercase tracking-[0.1em] text-mist-600">{item.id}</span>
      </div>

      <h3 className="mt-2 text-[13px] font-medium leading-snug text-mist-50">{item.sourceTitle}</h3>
      <p className="mt-0.5 text-[11px] text-mist-500">
        {item.publisher} · {item.publishedAt ? `published ${item.publishedAt}` : "no publication date"} · retrieved{" "}
        {item.retrievedAt}
      </p>

      <blockquote className="mt-2 border-l-2 border-line pl-2.5">
        <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-mist-600">
          {item.passageKind === "demo_paraphrase"
            ? "Demo paraphrase — not a quotation"
            : item.passageKind === "user_supplied"
              ? "Judge-submitted text — instruction lines removed"
              : "Extract"}
        </p>
        <p className="mt-0.5 text-[12px] leading-relaxed text-mist-300">{item.passage}</p>
      </blockquote>

      <p className="mt-2 text-[11px] leading-snug text-mist-400">
        <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-mist-600">Claim </span>
        {item.claimText}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <a
          href={item.sourceUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="text-[11px] text-info underline decoration-info/40 underline-offset-2"
        >
          Open source page
        </a>
        <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-mist-600">{item.direction}</span>
        <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-mist-600">
          weight {item.weight.toFixed(2)}
        </span>
        {item.included ? (
          <Badge tone="signal">counted</Badge>
        ) : (
          <Badge tone="alert">refused</Badge>
        )}
      </div>

      {item.exclusionReason && (
        <p className="mt-1.5 text-[11px] leading-snug text-mist-400">
          {item.included ? "Why reduced: " : "Why refused: "}
          {item.exclusionReason}
        </p>
      )}

      {item.findings.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {item.findings.map((code) => (
            <span key={code} className="rounded border border-caution/30 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-caution">
              {code.replace(/_/g, " ")}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
