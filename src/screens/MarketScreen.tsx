import { Link } from "react-router-dom";
import { Badge, ProvenanceBadge } from "../components/Badge";
import { Icon } from "../components/Icon";
import { PageHeader } from "../components/PageHeader";
import { Panel } from "../components/Panel";
import { demoCompanies } from "../data/demo/companies";
import { demoEvents } from "../data/demo/events";
import { demoFeed } from "../data/demo/feed";
import { useResearch } from "../state/ResearchStore";

const directionTone = (direction: string) =>
  direction === "positive" ? "signal" : direction === "negative" ? "alert" : "neutral";

export function MarketScreen() {
  const { history } = useResearch();
  const events = [...demoEvents].sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Market intelligence"
        title="Dated events, one source trail"
        description="Every company and event here is seeded demo data. Open a company or a single event to send it to the research desk."
        meta={
          <>
            <ProvenanceBadge provenance="demo" />
            <Badge tone="neutral">{demoCompanies.length} companies</Badge>
            <Badge tone="neutral">{demoEvents.length} events</Badge>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2">
        {demoCompanies.map((company) => {
          const companyEvents = demoEvents.filter((event) => event.companyId === company.id);
          const lastRun = history.find((record) => record.run.scope.companyId === company.id);
          return (
            <article key={company.id} className="flex flex-col rounded-lg border border-line bg-ink-900/80 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-semibold text-mist-50">{company.name}</h2>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-500">
                    {company.exchange}: {company.ticker} · {company.sector}
                  </p>
                </div>
                <Badge tone="caution">demo</Badge>
              </div>
              <p className="mt-2 text-[12px] leading-snug text-mist-400">{company.summary}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge tone="neutral">{companyEvents.length} events</Badge>
                {lastRun && (
                  <Badge tone={lastRun.run.judge.verdict === "positive" ? "signal" : lastRun.run.judge.verdict === "negative" ? "alert" : "caution"}>
                    last run {Math.round(lastRun.run.judge.probability * 100)}%
                  </Badge>
                )}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <Link
                  to={`/research?company=${company.id}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-signal/40 bg-signal/10 px-2.5 py-1.5 text-[12px] text-signal"
                >
                  Analyse company <Icon name="arrow" className="size-3.5" />
                </Link>
                <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-mist-600">
                  {company.sourceIds.length} source(s)
                </span>
              </div>
            </article>
          );
        })}
      </div>

      <Panel title="Event timeline" eyebrow="Seeded demo feed">
        <ol className="relative space-y-3 border-l border-line-soft pl-4">
          {events.map((event) => {
            const company = demoCompanies.find((item) => item.id === event.companyId);
            const feed = demoFeed.find((item) => item.eventId === event.id);
            return (
              <li key={event.id} className="relative">
                <span className="absolute -left-[21px] top-1.5 size-2 rounded-full border border-line bg-ink-900" aria-hidden="true" />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] text-mist-500">{event.date}</span>
                  <Badge tone={directionTone(event.direction)}>{event.direction}</Badge>
                  <Badge tone="neutral">{event.category}</Badge>
                </div>
                <p className="mt-1 text-[13px] font-medium text-mist-100">{event.title}</p>
                <p className="text-[11px] text-mist-500">
                  {company?.name} · {feed?.status.replace(/_/g, " ")} · {event.sourceIds.length} source(s)
                </p>
                <p className="mt-1 text-[11px] leading-snug text-mist-400">{event.summary}</p>
                <Link
                  to={`/research?company=${event.companyId}&event=${event.id}`}
                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-info underline decoration-info/40 underline-offset-2"
                >
                  Analyse this event
                </Link>
              </li>
            );
          })}
        </ol>
      </Panel>

      <p className="text-[11px] leading-relaxed text-mist-500">
        Every date above is a historical demo event, not current market information. No live feed is attached. The
        links go to real publisher landing pages. No figure, date or passage in this dataset is quoted from a real
        filing.
      </p>
    </div>
  );
}
