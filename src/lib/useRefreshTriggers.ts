import { onArticlesChanged } from "@/features/articles/articleEvents";
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * Calls `refresh` whenever data could have changed while this tab wasn't
 * looking: the tab becomes active again, the app returns to the
 * foreground, or an article is saved/deleted elsewhere in the app. This is
 * the "poll on focus" option from the plan — no realtime subscription.
 */
export function useRefreshTriggers(tabPath: string, refresh: () => void) {
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  });

  const { pathname } = useLocation();
  const wasActive = useRef(pathname === tabPath);
  useEffect(() => {
    const active = pathname === tabPath;
    if (active && !wasActive.current) refreshRef.current();
    wasActive.current = active;
  }, [pathname, tabPath]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshRef.current();
    };
    document.addEventListener("visibilitychange", onVisible);
    const stop = onArticlesChanged(() => refreshRef.current());
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      stop();
    };
  }, []);
}
