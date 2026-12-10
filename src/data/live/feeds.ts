/**
 * External context from official public RSS feeds.
 *
 * The browser asks the same-origin proxy for the raw feed. This module parses
 * it and never invents a field: a missing date stays missing, and a feed that
 * fails is reported as failed with its HTTP status.
 */

export type FeedId = "rbi" | "sebi" | "nse";

export interface FeedDefinition {
  id: FeedId;
  name: string;
  publisher: string;
  url: string;
  kind: "regulator" | "exchange";
  /** What the feed actually carries. */
  covers: string;
}

export const feedDefinitions: FeedDefinition[] = [
  {
    id: "rbi",
    name: "RBI press releases",
    publisher: "Reserve Bank of India",
    url: "https://www.rbi.org.in/pressreleases_rss.xml",
    kind: "regulator",
    covers: "Policy statements, circulars and regulator announcements",
  },
  {
    id: "sebi",
    name: "SEBI releases and orders",
    publisher: "Securities and Exchange Board of India",
    url: "https://www.sebi.gov.in/sebirss.xml",
    kind: "regulator",
    covers: "Press releases, circulars and orders",
  },
  {
    id: "nse",
    name: "NSE corporate announcements",
    publisher: "National Stock Exchange of India",
    url: "https://nsearchives.nseindia.com/content/RSS/Online_announcements.xml",
    kind: "exchange",
    covers: "Company announcements filed with the exchange",
  },
];

export const feedById = (id: FeedId): FeedDefinition | undefined => feedDefinitions.find((feed) => feed.id === id);

export interface FeedEntry {
  title: string;
  link: string;
  /** ISO date when the publisher gave one, otherwise null. Null is shown as "no date". */
  publishedAt: string | null;
  publishedRaw: string | null;
  summary: string;
}

export type SourceState = "idle" | "loading" | "live" | "cached" | "error" | "unavailable";

export interface LiveSource {
  id: FeedId;
  name: string;
  publisher: string;
  url: string;
  covers: string;
  state: SourceState;
  /** When this browser received the document. Never the publisher's clock. */
  retrievedAt: string | null;
  httpStatus: number | null;
  error: string | null;
  entries: FeedEntry[];
}

export class FeedParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FeedParseError";
  }
}

const entityMap: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  rsquo: "’",
  lsquo: "‘",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
};

export function decodeEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, code: string) => {
    if (code.startsWith("#x") || code.startsWith("#X")) {
      const point = Number.parseInt(code.slice(2), 16);
      return Number.isFinite(point) ? String.fromCodePoint(point) : match;
    }
    if (code.startsWith("#")) {
      const point = Number.parseInt(code.slice(1), 10);
      return Number.isFinite(point) ? String.fromCodePoint(point) : match;
    }
    return entityMap[code.toLowerCase()] ?? match;
  });
}

function unwrap(value: string): string {
  let out = value.trim();
  const cdata = out.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  if (cdata) out = cdata[1]!.trim();
  return out;
}

export function stripHtml(value: string): string {
  return decodeEntities(unwrap(value).replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block: string, name: string): string {
  const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return match ? unwrap(match[1]!) : "";
}

function toIso(raw: string): string | null {
  if (!raw) return null;
  const time = Date.parse(raw);
  if (!Number.isFinite(time)) return null;
  return new Date(time).toISOString();
}

/** Parse an RSS 2.0 document. Throws FeedParseError when it is not usable. */
export function parseFeedXml(xml: string): { title: string; entries: FeedEntry[] } {
  if (typeof xml !== "string" || xml.trim().length === 0) {
    throw new FeedParseError("The feed was empty.");
  }
  if (!/<rss[\s>]/i.test(xml) && !/<feed[\s>]/i.test(xml)) {
    throw new FeedParseError("The response is not an RSS or Atom document.");
  }

  const channelTitle = stripHtml(tag(xml, "title"));
  const blocks = xml.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi) ?? [];

  const entries = blocks
    .map((block) => {
      const title = stripHtml(tag(block, "title"));
      if (!title) return null;
      const link = stripHtml(tag(block, "link")) || stripHtml(tag(block, "guid"));
      const publishedRaw = stripHtml(tag(block, "pubDate")) || stripHtml(tag(block, "dc:date")) || null;
      const summary = stripHtml(tag(block, "description")).slice(0, 260);
      return {
        title: title.slice(0, 240),
        link,
        publishedAt: publishedRaw ? toIso(publishedRaw) : null,
        publishedRaw,
        summary,
      } satisfies FeedEntry;
    })
    .filter((entry): entry is FeedEntry => entry !== null)
    .slice(0, 12);

  if (entries.length === 0) {
    throw new FeedParseError("The feed contained no readable items.");
  }

  return { title: channelTitle, entries };
}

export type FetchFailureCode = "blocked" | "rate_limited" | "server" | "not_found" | "network" | "timeout" | "parse" | "unavailable";

/** Map an HTTP status to a plain code, so the UI never shows a raw number alone. */
export function failureFromStatus(status: number): FetchFailureCode {
  if (status === 401 || status === 403) return "blocked";
  if (status === 429) return "rate_limited";
  if (status === 404) return "not_found";
  if (status >= 500) return "server";
  return "network";
}

export const failureMessage: Record<FetchFailureCode, string> = {
  blocked: "The source refused access (HTTP 403). It may require sign-in or block automated requests.",
  rate_limited: "The source rate limited the request (HTTP 429). Cached content is shown if available.",
  server: "The source server returned an error. Try again later.",
  not_found: "The feed address was not found (HTTP 404).",
  network: "The source could not be reached from this network.",
  timeout: "The source did not answer in time.",
  parse: "The source answered, but the document could not be read as a feed.",
  unavailable: "This build has no server, so external feeds are not fetched. The demo dataset is in use.",
};

export interface ProxyPayload {
  id: string;
  url: string;
  xml: string;
  httpStatus: number;
  retrievedAt: string;
  cached: boolean;
}

/** Validate the proxy payload. Never trust a server response shape. */
export function readProxyPayload(value: unknown): ProxyPayload {
  const body = value as Partial<ProxyPayload> | null;
  if (!body || typeof body.xml !== "string" || body.xml.length === 0) {
    throw new FeedParseError("The proxy returned no document.");
  }
  return {
    id: String(body.id ?? ""),
    url: String(body.url ?? ""),
    xml: body.xml,
    httpStatus: Number(body.httpStatus ?? 200),
    retrievedAt: typeof body.retrievedAt === "string" ? body.retrievedAt : new Date().toISOString(),
    cached: body.cached === true,
  };
}
