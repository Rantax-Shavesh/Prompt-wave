import { describe, expect, it, beforeEach } from "vitest";
import {
  decodeEntities,
  failureFromStatus,
  failureMessage,
  parseFeedXml,
  readProxyPayload,
  stripHtml,
} from "../src/data/live/feeds";

// @ts-expect-error - plain Node ESM module, tested directly
import { clearSourceCache, loadSource, SourceError } from "../server/sourceProxy.mjs";

const rbiSample = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel>
  <title>PRESS RELEASES FROM RBI</title>
  <item>
    <title><![CDATA[Monetary Policy Statement, 2026-27]]></title>
    <link>https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=64116</link>
    <pubDate>Fri, 04 Dec 2026 19:20:00 +0530</pubDate>
    <description><![CDATA[<p>The Committee decided to keep the policy rate unchanged.</p>]]></description>
  </item>
  <item>
    <title>Premature redemption under Sovereign Gold Bond &amp; more</title>
    <link>https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=64161</link>
    <description>Redemption price &#8377; and &#x20B9; notes</description>
  </item>
</channel></rss>`;

const sebiSample = `<rss version="2.0"><channel><ttl>60</ttl><title>SEBI RSS Feed</title>
  <item><title>Extension of timelines for compliance</title><link>https://www.sebi.gov.in/media/press-releases.html</link></item>
  <item><title>Order against a broker</title><link>https://www.sebi.gov.in/enforcement/orders.html</link><pubDate>10 Dec 2026 08:00:05 +0530</pubDate></item>
</channel></rss>`;

const nseSample = `<rss xmlns:atom="http://www.w3.org/2005/Atom" version="2.0"><channel>
  <title>NSE News - List of announcements</title>
  <item><title>Company update</title><link>https://nsearchives.nseindia.com/content/announcement/1.pdf</link><pubDate>Thu, 10 Dec 2026 12:00:00 +0530</pubDate><description>Outcome of board meeting</description></item>
</channel></rss>`;

describe("RSS parsing", () => {
  it("reads titles, links and dates from an RBI-shaped feed", () => {
    const feed = parseFeedXml(rbiSample);
    expect(feed.title).toBe("PRESS RELEASES FROM RBI");
    expect(feed.entries).toHaveLength(2);
    expect(feed.entries[0]!.title).toBe("Monetary Policy Statement, 2026-27");
    expect(feed.entries[0]!.link).toContain("prid=64116");
    expect(feed.entries[0]!.publishedAt).toBe("2026-12-04T13:50:00.000Z");
    expect(feed.entries[0]!.publishedRaw).toBe("Fri, 04 Dec 2026 19:20:00 +0530");
    expect(feed.entries[0]!.summary).toBe("The Committee decided to keep the policy rate unchanged.");
  });

  it("keeps a missing date as null and never invents one", () => {
    const feed = parseFeedXml(rbiSample);
    expect(feed.entries[1]!.publishedAt).toBeNull();
    expect(feed.entries[1]!.publishedRaw).toBeNull();
    expect(feed.entries[1]!.title).toContain("Sovereign Gold Bond & more");
  });

  it("decodes numeric entities and currency signs", () => {
    const feed = parseFeedXml(rbiSample);
    expect(feed.entries[1]!.summary).toContain("₹");
  });

  it("reads a SEBI-shaped feed where some items have no date", () => {
    const feed = parseFeedXml(sebiSample);
    expect(feed.entries.map((entry) => entry.title)).toEqual([
      "Extension of timelines for compliance",
      "Order against a broker",
    ]);
    expect(feed.entries[0]!.publishedAt).toBeNull();
    expect(feed.entries[1]!.publishedAt).toBe("2026-12-10T02:30:05.000Z");
  });

  it("reads an NSE-shaped feed", () => {
    const feed = parseFeedXml(nseSample);
    expect(feed.entries[0]!.link).toMatch(/^https:\/\/nsearchives\.nseindia\.com/);
    expect(feed.entries[0]!.summary).toBe("Outcome of board meeting");
  });

  it("rejects an empty or non-feed document", () => {
    expect(() => parseFeedXml("")).toThrow(/empty/i);
    expect(() => parseFeedXml("<html><body>403 Forbidden</body></html>")).toThrow(/not an RSS/i);
    expect(() => parseFeedXml("<rss><channel><title>Empty</title></channel></rss>")).toThrow(/no readable items/i);
  });

  it("caps a very long feed and strips tags", () => {
    const long = `<rss><channel><title>T</title>${Array.from({ length: 40 }, (_, index) => `<item><title>Item ${index}</title><link>https://example.com/${index}</link></item>`).join("")}</channel></rss>`;
    const feed = parseFeedXml(long);
    expect(feed.entries).toHaveLength(12);
    expect(stripHtml("<p>a &amp; b</p>")).toBe("a & b");
    expect(decodeEntities("&#x2713; &#10003;")).toBe("✓ ✓");
  });
});

describe("feed failure handling", () => {
  it("maps HTTP status to a plain code and message", () => {
    expect(failureFromStatus(403)).toBe("blocked");
    expect(failureFromStatus(429)).toBe("rate_limited");
    expect(failureFromStatus(404)).toBe("not_found");
    expect(failureFromStatus(500)).toBe("server");
    expect(failureFromStatus(418)).toBe("network");
    expect(failureMessage.blocked).toMatch(/403/);
    expect(failureMessage.rate_limited).toMatch(/429/);
  });

  it("validates the proxy payload and rejects an empty document", () => {
    const payload = readProxyPayload({
      id: "rbi",
      url: "https://www.rbi.org.in/pressreleases_rss.xml",
      xml: rbiSample,
      httpStatus: 200,
      retrievedAt: "2026-12-10T03:00:00.000Z",
      cached: false,
    });
    expect(payload.xml).toContain("<rss");
    expect(payload.cached).toBe(false);
    expect(() => readProxyPayload({ xml: "" })).toThrow(/no document/i);
    expect(() => readProxyPayload(null)).toThrow(/no document/i);
  });
});

describe("source proxy", () => {
  beforeEach(() => clearSourceCache());

  const fakeResponse = (body: string, status = 200) =>
    new Response(body, { status, headers: { "Content-Type": "application/rss+xml" } });

  const failureOf = async (promise: Promise<unknown>) => {
    try {
      await promise;
      return null;
    } catch (error) {
      return error as { code?: string; httpStatus?: number };
    }
  };

  it("fetches an allowlisted feed and caches it for five minutes", async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return fakeResponse(rbiSample);
    };
    const first = await loadSource("rbi", { fetch: fetchImpl, now: () => 1_000 });
    expect(first.cached).toBe(false);
    expect(first.xml).toContain("<rss");
    const second = await loadSource("rbi", { fetch: fetchImpl, now: () => 2_000 });
    expect(second.cached).toBe(true);
    expect(calls).toBe(1);

    const later = await loadSource("rbi", { fetch: fetchImpl, now: () => 1_000 + 6 * 60_000 });
    expect(later.cached).toBe(false);
    expect(calls).toBe(2);
  });

  it("rejects an unknown source id", async () => {
    await expect(loadSource("unknown", { fetch: async () => fakeResponse("") })).rejects.toMatchObject({
      code: "not_found",
    });
  });

  it("reports a blocked feed with its HTTP status instead of guessing content", async () => {
    await expect(loadSource("sebi", { fetch: async () => fakeResponse("Forbidden", 403) })).rejects.toBeInstanceOf(SourceError);
    const failure = await failureOf(loadSource("sebi", { fetch: async () => fakeResponse("Forbidden", 403) }));
    expect(failure?.code).toBe("blocked");
    expect(failure?.httpStatus).toBe(403);
  });

  it("reports a rate limit and a timeout as separate codes", async () => {
    const limited = await failureOf(loadSource("nse", { fetch: async () => fakeResponse("slow down", 429) }));
    expect(limited?.code).toBe("rate_limited");

    const timeout = await failureOf(
      loadSource("nse", {
        fetch: async () => {
          throw Object.assign(new Error("aborted"), { name: "TimeoutError" });
        },
      }),
    );
    expect(timeout?.code).toBe("timeout");
  });

  it("does not cache a failed fetch", async () => {
    let calls = 0;
    const failing = async () => {
      calls += 1;
      return fakeResponse("error", 500);
    };
    await loadSource("rbi", { fetch: failing }).catch(() => null);
    await loadSource("rbi", { fetch: failing }).catch(() => null);
    expect(calls).toBe(2);
  });
});
