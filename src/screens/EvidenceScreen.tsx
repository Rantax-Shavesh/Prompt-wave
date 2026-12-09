import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge, ProvenanceBadge } from "../components/Badge";
import { Icon } from "../components/Icon";
import { PageHeader } from "../components/PageHeader";
import { Panel } from "../components/Panel";
import { EvidenceCard } from "../components/research/EvidenceCard";
import { useResearch } from "../state/ResearchStore";
import { tierLabel } from "../analysis/trust";
import type { TrustTier } from "../types/research";

type Filter = "all" | "counted" | "refused" | "flagged";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "counted", label: "Counted" },
  { id: "refused", label: "Refused" },
  { id: "flagged", label: "Flagged" },
];

const tiers: { tier: TrustTier; note: string }[] = [
  { tier: "verified", note: "A live source was retrieved and checked. Not reached in this build." },
  { tier: "corroborated", note: "A supported claim with two independent primary source kinds. Full weight." },
  { tier: "unverified", note: "One source, or a declared source that was not read. Half weight." },
  { tier: "opinion", note: "A research note or forecast. One quarter weight, never a fact." },
  { tier: "rumour", note: "Social post or single news item. Recorded, refused, zero weight." },
  { tier: "blocked", note: "Instruction-like text or an unsupported allegation. Quarantined." },
];

export function EvidenceScreen() {
  const { latest } = useResearch();
  const [filter, setFilter] = useState<Filter>("all");

  if (!latest) {
    return (
      <div className="space-y-4">
        <PageHeader
          eyebrow="Evidence desk"
          title="Every claim, its source and its verdict"
          description="The evidence desk sorts each item into counted, reduced or refused, with the reason attached."
          meta={<ProvenanceBadge provenance="demo" />}
        />
        <Panel title="Run the desk first" eyebrow="No run in this session">
          <p className="text-[12px] leading-relaxed text-mist-300">
            The evidence desk reads the latest research run. Run one analysis, then every counted and refused item will
            appear here.
          </p>
          <Link
            to="/research"
            className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-signal/40 bg-signal/10 px-2.5 py-1.5 text-[12px] text-signal"
          >
            Go to research <Icon name="arrow" className="size-3.5" />
          </Link>
        </Panel>
      </div>
    );
  }

  const run = latest.run;
  const items = [...run.evidence, ...run.excluded];
  const visible = items.filter((item) => {
    if (filter === "counted") return item.included;
    if (filter === "refused") return !item.included;
    if (filter === "flagged") return item.findings.length > 0;
    return true;
  });

  const sources = [
    ...new Map(
      items.map((item) => [
        `${item.sourceTitle}|${item.publisher}`,
        { title: item.sourceTitle, publisher: item.publisher, url: item.sourceUrl, verification: item.verification },
      ]),
    ).values(),
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Evidence desk"
        title="Every claim, its source and its verdict"
        description="Each item shows the publisher, a passage or demo paraphrase, the verification state and the reason it was counted or refused."
        meta={
          <>
            <ProvenanceBadge provenance="demo" />
            <Badge tone="neutral">{items.length} items</Badge>
            <Badge tone="signal">{run.evidence.length} counted</Badge>
            <Badge tone="alert">{run.excluded.length} refused</Badge>
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {filters.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setFilter(entry.id)}
            aria-pressed={filter === entry.id}
            className={`rounded-md border px-2.5 py-1.5 text-[12px] ${
              filter === entry.id ? "border-signal/40 bg-signal/10 text-signal" : "border-line bg-ink-800 text-mist-300"
            }`}
          >
            {entry.label}
          </button>
        ))}
        <span className="ml-auto self-center font-mono text-[10px] uppercase tracking-[0.1em] text-mist-600">
          {run.scope.companyName}
        </span>
      </div>

      <div className="space-y-2">
        {visible.map((item) => (
          <EvidenceCard key={item.id} item={item} />
        ))}
        {visible.length === 0 && (
          <p className="rounded-lg border border-line bg-ink-900/70 px-3 py-4 text-[12px] text-mist-500">
            No item matches this filter.
          </p>
        )}
      </div>

      <Panel title="Source index" eyebrow="What each link is">
        <ul className="divide-y divide-line-soft">
          {sources.map((source) => (
            <li key={`${source.title}-${source.publisher}`} className="py-2 first:pt-0 last:pb-0">
              <p className="text-[12px] font-medium text-mist-100">{source.title}</p>
              <p className="text-[11px] text-mist-500">{source.publisher}</p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-[11px] text-info underline decoration-info/40 underline-offset-2"
                >
                  {source.url}
                </a>
                <Badge tone={source.verification === "verified" ? "signal" : "caution"}>
                  {source.verification === "verified" ? "verified" : "unverified"}
                </Badge>
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Trust tiers" eyebrow="How weight is set">
        <ul className="space-y-1.5">
          {tiers.map((entry) => (
            <li key={entry.tier} className="flex gap-2 text-[11px] leading-snug text-mist-400">
              <span className="w-20 shrink-0 font-mono text-[9px] uppercase tracking-[0.1em] text-mist-500">
                {tierLabel[entry.tier]}
              </span>
              <span>{entry.note}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
