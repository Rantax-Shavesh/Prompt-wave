import type { EvidenceItem } from "../../types/research";
import { Badge } from "../Badge";
import { tierLabel } from "../../analysis/trust";

const tierTone = (tier: EvidenceItem["trustTier"]) =>
  tier === "verified" || tier === "corroborated"
    ? ("signal" as const)
    : tier === "opinion"
      ? ("caution" as const)
      : tier === "blocked" || tier === "rumour"
        ? ("alert" as const)
        : ("neutral" as const);

/**
 * One evidence record. Source, passage, verification state and the reason the
 * item was counted, reduced or refused.
 */
export function EvidenceCard({ item, compact = false }: { item: EvidenceItem; compact?: boolean }) {
  const stripe = item.included
    ? item.direction === "positive"
      ? "bg-signal/70"
      : item.direction === "negative"
        ? "bg-alert/70"
        : "bg-mist-600"
    : "bg-alert/50";

  return (
    <article className={`relative rounded-lg bg-ink-850/60 pl-3.5 ${compact ? "py-2.5 pr-3" : "py-3 pr-3.5"}`}>
      <span className={`absolute inset-y-1.5 left-0 w-0.5 rounded-full ${stripe}`} aria-hidden="true" />

      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={tierTone(item.trustTier)}>{tierLabel[item.trustTier]}</Badge>
        <Badge tone={item.label === "demo" ? "caution" : "info"}>
          {item.label === "demo" ? "Demo" : item.label === "user_unverified" ? "Judge submitted" : item.label}
        </Badge>
        <span className="ml-auto font-mono text-[9px] text-mist-600">{item.id}</span>
      </div>

      <h3 className="mt-1.5 text-[13px] font-medium leading-snug text-mist-50">{item.sourceTitle}</h3>
      <p className="mt-0.5 text-[11px] text-mist-500">
        {item.publisher}
        {item.publishedAt ? ` · published ${item.publishedAt}` : " · no publication date"} · retrieved {item.retrievedAt}
      </p>

      <blockquote className="mt-2 border-l border-line pl-2.5">
        <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-mist-600">
          {item.passageKind === "demo_paraphrase"
            ? "Demo paraphrase — not a quotation"
            : item.passageKind === "user_supplied"
              ? "Judge-submitted text — instruction lines removed"
              : "Extract"}
        </p>
        <p className="mt-0.5 text-[12px] leading-relaxed text-mist-300">{item.passage}</p>
      </blockquote>

      <p className="mt-2 text-[11px] leading-snug text-mist-400">
        <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-mist-600">Claim </span>
        {item.claimText}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <a
          href={item.sourceUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="text-[11px] font-medium text-info underline decoration-info/30 underline-offset-2 hover:decoration-info"
        >
          Open source
        </a>
        <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-mist-600">{item.direction}</span>
        <span className="numeric font-mono text-[9px] uppercase tracking-[0.08em] text-mist-600">
          weight {item.weight.toFixed(2)}
        </span>
        <Badge tone={item.included ? "signal" : "alert"}>{item.included ? "counted" : "refused"}</Badge>
      </div>

      {item.exclusionReason && (
        <p className="mt-1.5 text-[11px] leading-snug text-mist-400">
          <span className="text-mist-500">{item.included ? "Why reduced: " : "Why refused: "}</span>
          {item.exclusionReason}
        </p>
      )}

      {item.findings.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {item.findings.map((code) => (
            <span
              key={code}
              className="rounded border border-caution/30 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-caution"
            >
              {code.replace(/_/g, " ")}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
