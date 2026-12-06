import { useCallback, useEffect, useRef, useState } from "react";

export type AsyncData<T> = {
  data: T | undefined;
  error: string | null;
  loading: boolean;
  /** Re-run the fetcher, keeping the current data visible meanwhile. */
  reload: () => Promise<void>;
};

/**
 * Minimal fetch-on-mount hook. Re-fetches when `key` changes; stale
 * responses from an earlier key are ignored. The fetcher may close over
 * anything — only `key` decides when it re-runs.
 */
export function useAsyncData<T>(
  key: string,
  fetcher: () => Promise<T>,
): AsyncData<T> {
  const [state, setState] = useState<{
    key: string;
    data: T | undefined;
    error: string | null;
    loading: boolean;
  }>({ key, data: undefined, error: null, loading: true });

  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });
  const latestKey = useRef(key);

  const run = useCallback(async (runKey: string) => {
    latestKey.current = runKey;
    setState((s) =>
      s.key === runKey
        ? { ...s, loading: true, error: null }
        : { key: runKey, data: undefined, error: null, loading: true },
    );
    try {
      const data = await fetcherRef.current();
      if (latestKey.current === runKey) {
        setState({ key: runKey, data, error: null, loading: false });
      }
    } catch (err) {
      if (latestKey.current === runKey) {
        const error = err instanceof Error ? err.message : String(err);
        setState((s) => ({ ...s, error, loading: false }));
      }
    }
  }, []);

  useEffect(() => {
    void run(key);
  }, [key, run]);

  const reload = useCallback(() => run(latestKey.current), [run]);

  const current = state.key === key;
  return {
    data: current ? state.data : undefined,
    error: current ? state.error : null,
    loading: current ? state.loading : true,
    reload,
  };
}
