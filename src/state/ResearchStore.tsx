import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { FeedItem, ResearchInput, ResearchRun, ResearchRunRecord } from "../types/research";
import { runResearch } from "../analysis/pipeline";

/**
 * Shared research state.
 * The feed, the run history and the last diff live here so the Market,
 * Research and Evidence screens all read the same run.
 */

interface ResearchStore {
  judgeFeed: FeedItem[];
  history: ResearchRunRecord[];
  latest: ResearchRunRecord | null;
  busy: boolean;
  error: string | null;
  run: (input: ResearchInput, feed?: FeedItem[]) => Promise<ResearchRunRecord | null>;
  runScenario: (item: FeedItem) => Promise<void>;
  addFeed: (item: FeedItem) => void;
  removeFeed: (id: string) => void;
  clearFeed: () => void;
}

const ResearchContext = createContext<ResearchStore | null>(null);

const STORAGE_KEY = "sentinel.research.v1";

interface StoredState {
  judgeFeed: FeedItem[];
  history: ResearchRunRecord[];
}

/** Session memory only. A refresh keeps the desk usable; closing the tab clears it. */
function loadStored(): StoredState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { judgeFeed: [], history: [] };
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    return {
      judgeFeed: Array.isArray(parsed.judgeFeed) ? parsed.judgeFeed : [],
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 6) : [],
    };
  } catch {
    return { judgeFeed: [], history: [] };
  }
}

const sameScope = (run: ResearchRun, input: ResearchInput): boolean =>
  run.scope.companyId === input.companyId && run.scope.eventId === input.eventId;

export function ResearchProvider({ children }: { children: ReactNode }) {
  const stored = useRef<StoredState | null>(null);
  if (stored.current === null) stored.current = loadStored();

  const [judgeFeed, setJudgeFeed] = useState<FeedItem[]>(stored.current.judgeFeed);
  const [history, setHistory] = useState<ResearchRunRecord[]>(stored.current.history);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const historyRef = useRef<ResearchRunRecord[]>(stored.current.history);
  const feedRef = useRef<FeedItem[]>(stored.current.judgeFeed);
  const busyRef = useRef(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ judgeFeed, history: history.slice(0, 6) }));
    } catch {
      // Storage can be full or blocked. The desk keeps working without it.
    }
  }, [judgeFeed, history]);

  const execute = useCallback(async (input: ResearchInput, feed: FeedItem[]): Promise<ResearchRunRecord | null> => {
    try {
      const previous = historyRef.current.find((record) => sameScope(record.run, input))?.run ?? null;
      const record = await runResearch(input, { judgeFeed: feed, previousRun: previous });
      historyRef.current = [record, ...historyRef.current].slice(0, 10);
      setHistory(historyRef.current);
      setError(null);
      return record;
    } catch {
      setError("The research run failed. The desk kept the last result on screen.");
      return null;
    }
  }, []);

  const run = useCallback(
    async (input: ResearchInput, feed?: FeedItem[]) => {
      if (busyRef.current) return null;
      busyRef.current = true;
      setBusy(true);
      const record = await execute(input, feed ?? feedRef.current);
      busyRef.current = false;
      setBusy(false);
      return record;
    },
    [execute],
  );

  const runScenario = useCallback(
    async (item: FeedItem) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      const input: ResearchInput = {
        question: `What does the latest filing trail say about ${item.companyId.replace("co-demo-", "")} and the next two quarters?`,
        companyId: item.companyId,
        eventId: null,
      };
      const hasBaseline = historyRef.current.some(
        (record) =>
          record.run.scope.companyId === item.companyId &&
          record.run.evidence.every((evidence) => evidence.label === "demo"),
      );
      if (!hasBaseline) {
        feedRef.current = [];
        setJudgeFeed([]);
        await execute(input, []);
      }
      feedRef.current = [...feedRef.current.filter((entry) => entry.id !== item.id), item];
      setJudgeFeed(feedRef.current);
      await execute(input, feedRef.current);
      busyRef.current = false;
      setBusy(false);
    },
    [execute],
  );

  const addFeed = useCallback((item: FeedItem) => {
    feedRef.current = [...feedRef.current.filter((entry) => entry.id !== item.id), item];
    setJudgeFeed(feedRef.current);
  }, []);

  const removeFeed = useCallback((id: string) => {
    feedRef.current = feedRef.current.filter((entry) => entry.id !== id);
    setJudgeFeed(feedRef.current);
  }, []);

  const clearFeed = useCallback(() => {
    feedRef.current = [];
    setJudgeFeed([]);
  }, []);

  const value = useMemo<ResearchStore>(
    () => ({
      judgeFeed,
      history,
      latest: history[0] ?? null,
      busy,
      error,
      run,
      runScenario,
      addFeed,
      removeFeed,
      clearFeed,
    }),
    [judgeFeed, history, busy, error, run, runScenario, addFeed, removeFeed, clearFeed],
  );

  return <ResearchContext.Provider value={value}>{children}</ResearchContext.Provider>;
}

export function useResearch(): ResearchStore {
  const store = useContext(ResearchContext);
  if (!store) throw new Error("useResearch must be used inside ResearchProvider.");
  return store;
}

export function latestForCompany(history: ResearchRunRecord[], companyId: string | null): ResearchRunRecord | null {
  return history.find((record) => record.run.scope.companyId === companyId) ?? null;
}
