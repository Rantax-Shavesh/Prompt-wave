import { Link } from "react-router-dom";
import { Badge, ProvenanceBadge } from "../components/Badge";
import { Icon } from "../components/Icon";
import { LiveSourcesPanel } from "../components/LiveSourcesPanel";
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
        description="Every company and event here is seeded demo data. External context above comes from official public feeds and is never mixed into the evidence score."
        meta={
          <>
            <ProvenanceBadge provenance="demo" />
            <Badge tone="neutral">{demoCompanies.length} companies</Badge>
            <Badge tone="neutral">{demoEvents.length} historical events</Badge>
          </>
        }
      />

      <LiveSourcesPanel />

      <div className="grid gap-3 sm:grid-cols-2">
        {demoCompanies.map((company) => {
          const companyEvents = demoEvents.filter((event) => event.companyId === company.id);
          const lastRun = history.find((record) => record.run.scope.companyId === company.id);
          return (
            <article key={company.id} className="flex flex-col rounded-xl border border-line-soft bg-ink-900 px-4 py-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold leading-snug text-mist-50">{company.name}</h2>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-mist-500">
                    {company.exchange}: {company.ticker} · {company.sector}
                  </p>
                </div>
                <Badge tone="caution">demo</Badge>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-mist-400">{company.summary}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line-soft pt-2.5">
                <span className="text-[11px] text-mist-500">{companyEvents.length} events</span>
                <span className="text-[11px] text-mist-500">{company.sourceIds.length} sources</span>
                {lastRun && (
                  <span className="text-[11px] text-mist-400">
                    last run <span className="numeric font-medium text-mist-100">{Math.round(lastRun.run.judge.probability * 100)}%</span>
                  </span>
                )}
                <Link
                  to={`/research?company=${company.id}`}
                  className="ml-auto inline-flex items-center gap-1 text-[12px] font-medium text-signal hover:text-mist-50"
                >
                  Analyse <Icon name="arrow" className="size-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      <Panel title="Event timeline" eyebrow="Historical demo feed">
        <ol className="relative space-y-4 border-l border-line pl-4">
          {events.map((event) => {
            const company = demoCompanies.find((item) => item.id === event.companyId);
            const feed = demoFeed.find((item) => item.eventId === event.id);
            return (
              <li key={event.id} className="relative">
                <span className="absolute -left-[21px] top-1.5 size-2 rounded-full border border-ink-900 bg-mist-500" aria-hidden="true" />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="numeric font-mono text-[10px] text-mist-500">{event.date}</span>
                  <Badge tone={directionTone(event.direction)}>{event.direction}</Badge>
                  <Badge tone="neutral">{event.category}</Badge>
                </div>
                <p className="mt-1 text-[13px] font-medium leading-snug text-mist-100">{event.title}</p>
                <p className="text-[11px] text-mist-500">
                  {company?.name} · {feed?.status.replace(/_/g, " ")} · {event.sourceIds.length} source(s)
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-mist-400">{event.summary}</p>
                <Link
                  to={`/research?company=${event.companyId}&event=${event.id}`}
                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-info underline decoration-info/30 underline-offset-2"
                >
                  Analyse this event
                </Link>
              </li>
            );
          })}
        </ol>
      </Panel>

      <p className="text-[11px] leading-relaxed text-mist-500">
        Every date above is a historical demo event, not current market information. The links go to real publisher
        landing pages. No figure, date or passage in this dataset is quoted from a real filing.
      </p>
    </div>
  );
}
