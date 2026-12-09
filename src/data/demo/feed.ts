import type { FeedItem, FeedStatus } from "../../types/research";
import { demoClaims } from "./claims";
import { demoEvents } from "./events";
import { demoSources } from "./sources";

/**
 * The research feed is the entry point of the Phase 1 workflow.
 * Each demo item mirrors one seeded event. The text is demo context, not a
 * quoted article. Judge-injected items use the same shape at run time.
 */

function statusForEvent(category: string): FeedStatus {
  if (category === "regulatory") return "news_report";
  if (category === "management") return "exchange_filing";
  if (category === "capital") return "exchange_filing";
  if (category === "results") return "exchange_filing";
  return "news_report";
}

export const demoFeed: FeedItem[] = demoEvents.map((event) => {
  const claim = demoClaims.find((item) => item.id === event.claimIds[0]);
  const source = demoSources.find((item) => item.id === event.sourceIds[0]);
  return {
    id: `feed-${event.id}`,
    eventId: event.id,
    companyId: event.companyId,
    date: event.date,
    title: event.title,
    content: event.summary,
    sourceName: source?.publisher ?? "Unknown publisher",
    sourceUrl: source?.url ?? "https://www.nseindia.com/",
    status: statusForEvent(event.category),
    origin: "demo" as const,
    direction: event.direction,
    category: event.category,
    claimIds: event.claimIds,
    claimText: claim?.text ?? event.title,
  };
});
