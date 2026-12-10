import { Badge } from "./Badge";
import { Icon } from "./Icon";
import { Panel } from "./Panel";
import { Button } from "./ui";
import { useLiveSources, sourceStatusLabel } from "../state/LiveSources";
import type { LiveSource } from "../data/live/feeds";

const stateTone = (source: LiveSource): "signal" | "info" | "alert" | "neutral" => {
  if (source.state === "live") return "signal";
  if (source.state === "cached") return "info";
  if (source.state === "error") return "alert";
  return "neutral";
};

function when(value: string | null): string {
  if (!value) return "not retrieved";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "unknown";
  return `${date.toISOString().replace("T", " ").slice(0, 16)} UTC`;
}

function SourceCard({ source }: { source: LiveSource }) {
  const latest = source.entries[0];
  return (
    <article className="rounded-lg bg-ink-850 px-3 py-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold leading-snug text-mist-100">{source.name}</p>
          <p className="mt-0.5 text-[10px] leading-snug text-mist-500">{source.publisher}</p>
        </div>
        <Badge tone={stateTone(source)}>{sourceStatusLabel(source.state, source.httpStatus)}</Badge>
      </div>

      {source.state === "error" || source.state === "unavailable" ? (
        <p className="mt-2 text-[11px] leading-snug text-alert/90">{source.error}</p>
      ) : null}

      {latest ? (
        <div className="mt-2.5">
          <a
            href={latest.link || source.url}
            target="_blank"
            rel="noreferrer noopener"
            className="text-[12px] font-medium leading-snug text-mist-100 underline decoration-line underline-offset-2 hover:decoration-mist-400"
          >
            {latest.title}
          </a>
          <p className="mt-1 text-[10px] text-mist-500">
            {latest.publishedRaw ? `${latest.publishedRaw} · publisher date` : "Publisher gave no date"}
          </p>
          <p className="mt-1.5 text-[10px] text-mist-600">
            Retrieved {when(source.retrievedAt)} · {source.entries.length} item(s) in this read
          </p>
        </div>
      ) : source.state !== "error" && source.state !== "unavailable" ? (
        <div className="mt-2.5 space-y-1.5" aria-hidden="true">
          <div className="h-2 w-11/12 animate-pulse rounded bg-ink-750" />
          <div className="h-2 w-8/12 animate-pulse rounded bg-ink-750" />
        </div>
      ) : null}

      <p className="mt-2.5 text-[10px] leading-snug text-mist-600">{source.covers}</p>
      <a
        href={source.url}
        target="_blank"
        rel="noreferrer noopener"
        className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-info underline decoration-info/30 underline-offset-2"
      >
        Open official feed <Icon name="arrow" className="size-2.5" />
      </a>
    </article>
  );
}

export function LiveSourcesPanel({ compact = false }: { compact?: boolean }) {
  const { sources, refresh, loading } = useLiveSources();
  const live = sources.filter((source) => source.state === "live").length;
  const cached = sources.filter((source) => source.state === "cached").length;
  const failed = sources.filter((source) => source.state === "error").length;

  return (
    <Panel
      title={compact ? "External feeds" : "External context"}
      eyebrow="Official public feeds"
      action={
        <Button size="sm" variant="secondary" onClick={() => void refresh()} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh"}
        </Button>
      }
    >
      <p className="text-[12px] leading-relaxed text-mist-400">
        Headlines are pulled from official public RSS feeds through a same-origin proxy, with a five-minute server
        cache. {live > 0 ? `${live} feed(s) answered just now.` : cached > 0 ? `${cached} feed(s) from the session cache.` : "No feed has answered in this session."}
        {failed > 0 ? ` ${failed} feed(s) failed; the reason is shown on each card.` : ""}
      </p>

      <div className={`mt-3 grid gap-2.5 ${compact ? "sm:grid-cols-3" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
        {sources.map((source) => (
          <SourceCard key={source.id} source={source} />
        ))}
      </div>

      <p className="mt-3 border-t border-line-soft pt-2.5 text-[11px] leading-snug text-mist-500">
        These headlines are context only. They are not scored as evidence, they are not a research run, and this build
        shows no live prices. A retrieval time is when this browser received the document, not a market timestamp.
      </p>
    </Panel>
  );
}
