// Allowlisted proxy for official public RSS feeds.
// The browser never calls a third-party host directly. No key, no cookie and
// no attempt to bypass access control: only these three public documents.

export const SOURCES = {
  rbi: {
    name: "RBI press releases",
    url: "https://www.rbi.org.in/pressreleases_rss.xml",
  },
  sebi: {
    name: "SEBI releases and orders",
    url: "https://www.sebi.gov.in/sebirss.xml",
  },
  nse: {
    name: "NSE corporate announcements",
    url: "https://nsearchives.nseindia.com/content/RSS/Online_announcements.xml",
  },
};

const CACHE_MS = 5 * 60_000;
const TIMEOUT_MS = 10_000;
const MAX_BYTES = 400 * 1024;
const USER_AGENT = "SENTINEL/0.4 (educational research prototype; contact: project README)";

const cache = new Map();

export class SourceError extends Error {
  constructor(code, message, status = 502, httpStatus = null) {
    super(message);
    this.name = "SourceError";
    this.code = code;
    this.status = status;
    this.httpStatus = httpStatus;
  }
}

function classify(httpStatus) {
  if (httpStatus === 401 || httpStatus === 403) return "blocked";
  if (httpStatus === 429) return "rate_limited";
  if (httpStatus === 404) return "not_found";
  return "server";
}

/**
 * Fetch one allowlisted feed. A successful response is cached for five
 * minutes; a failure is never replaced by invented content.
 */
export async function loadSource(id, options = {}) {
  const definition = SOURCES[id];
  if (!definition) throw new SourceError("not_found", "Unknown source id.", 404);

  const now = options.now ?? (() => Date.now());
  const fetchImpl = options.fetch ?? fetch;
  const cached = cache.get(id);
  if (cached && now() - cached.at < CACHE_MS) {
    return { ...cached.payload, cached: true };
  }

  let response;
  try {
    response = await fetchImpl(definition.url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.5",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
    throw new SourceError(timedOut ? "timeout" : "network", timedOut ? "The source did not answer in time." : "The source could not be reached.");
  }

  if (!response.ok) {
    throw new SourceError(
      classify(response.status),
      `The source answered HTTP ${response.status}.`,
      502,
      response.status,
    );
  }

  const length = Number(response.headers.get("content-length") || 0);
  if (length > MAX_BYTES) throw new SourceError("server", "The source document is too large.", 502, response.status);

  const xml = await response.text();
  if (xml.length > MAX_BYTES) throw new SourceError("server", "The source document is too large.", 502, response.status);
  if (!xml.trim().startsWith("<")) throw new SourceError("parse", "The source did not return a document.", 502, response.status);

  const payload = {
    id,
    url: definition.url,
    xml,
    httpStatus: response.status,
    retrievedAt: new Date(now()).toISOString(),
    cached: false,
  };
  cache.set(id, { at: now(), payload });
  return payload;
}

/** Test hook only. */
export function clearSourceCache() {
  cache.clear();
}
