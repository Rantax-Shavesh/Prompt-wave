import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DEMO_ONLY } from "../config";
import {
  failureFromStatus,
  failureMessage,
  feedDefinitions,
  parseFeedXml,
  readProxyPayload,
  type FetchFailureCode,
  type LiveSource,
  type SourceState,
} from "../data/live/feeds";

/**
 * External context state.
 *
 * A failed feed stays failed. A cached document keeps its original retrieval
 * time. Nothing here is merged into the research evidence, and nothing is
 * presented as a live price.
 */

interface LiveStore {
  sources: LiveSource[];
  refresh: (id?: string) => Promise<void>;
  loading: boolean;
}

const LiveContext = createContext<LiveStore | null>(null);

const STORAGE_KEY = "sentinel.live.v1";

function blankSources(): LiveSource[] {
  return feedDefinitions.map((feed) => ({
    id: feed.id,
    name: feed.name,
    publisher: feed.publisher,
    url: feed.url,
    covers: feed.covers,
    state: "idle" as SourceState,
    retrievedAt: null,
    httpStatus: null,
    error: null,
    entries: [],
  }));
}

function readCache(): LiveSource[] | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { sources?: LiveSource[] };
    if (!Array.isArray(parsed.sources)) return null;
    return parsed.sources.filter((item) => typeof item?.id === "string").slice(0, 3);
  } catch {
    return null;
  }
}

async function loadOne(source: LiveSource): Promise<LiveSource> {
  if (DEMO_ONLY) {
    return { ...source, state: "unavailable", error: failureMessage.unavailable };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(`/api/sources/${source.id}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as
        | { error?: { code?: string; message?: string; httpStatus?: number } }
        | null;
      const httpStatus = body?.error?.httpStatus ?? response.status;
      const code = (body?.error?.code as FetchFailureCode | undefined) ?? failureFromStatus(response.status);
      return {
        ...source,
        state: "error",
        httpStatus,
        error: body?.error?.message ? `${failureMessage[code] ?? body.error.message}` : failureMessage[code] ?? failureMessage.server,
      };
    }
    const payload = readProxyPayload(await response.json());
    const parsed = parseFeedXml(payload.xml);
    return {
      ...source,
      state: payload.cached ? "cached" : "live",
      retrievedAt: payload.retrievedAt,
      httpStatus: payload.httpStatus,
      error: null,
      entries: parsed.entries,
    };
  } catch (error) {
    const aborted = error instanceof DOMException && error.name === "AbortError";
    return {
      ...source,
      state: "error",
      httpStatus: null,
      error: aborted ? failureMessage.timeout : failureMessage.network,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function LiveSourcesProvider({ children }: { children: ReactNode }) {
  const initial = useRef<LiveSource[] | null>(null);
  if (initial.current === null) {
    const cached = readCache();
    initial.current = cached ? blankSources().map((base) => cached.find((item) => item.id === base.id) ?? base) : blankSources();
  }

  const [sources, setSources] = useState<LiveSource[]>(initial.current);
  const [loading, setLoading] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ sources: sources.filter((item) => item.retrievedAt) }));
    } catch {
      // Storage can be full or blocked. The desk still works.
    }
  }, [sources]);

  const refresh = useCallback(async (id?: string) => {
    setLoading(true);
    setSources((current) =>
      current.map((item) => (!id || item.id === id ? { ...item, state: item.entries.length > 0 ? "cached" : "loading" } : item)),
    );
    const targets = feedDefinitions.filter((feed) => !id || feed.id === id);
    const results = await Promise.all(
      targets.map((feed) => {
        const base = blankSources().find((item) => item.id === feed.id)!;
        return loadOne(base);
      }),
    );
    if (!mounted.current) return;
    setSources((current) =>
      current.map((item) => {
        const next = results.find((result) => result.id === item.id);
        if (!next) return item;
        if (next.state === "error" && item.entries.length > 0) {
          return { ...item, state: "error", error: next.error, httpStatus: next.httpStatus };
        }
        return next;
      }),
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<LiveStore>(() => ({ sources, refresh, loading }), [sources, refresh, loading]);
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

export function useLiveSources(): LiveStore {
  const store = useContext(LiveContext);
  if (!store) throw new Error("useLiveSources must be used inside LiveSourcesProvider.");
  return store;
}

export function sourceStatusLabel(state: SourceState, httpStatus: number | null): string {
  if (state === "live") return "Live";
  if (state === "cached") return "Cached";
  if (state === "loading") return "Fetching…";
  if (state === "unavailable") return "Not connected";
  if (state === "error") return httpStatus ? `Failed ${httpStatus}` : "Failed";
  return "Not loaded";
}
