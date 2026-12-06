import { useCallback, useLayoutEffect, useRef, useState } from "react";

/**
 * Remembers a scroll container's position in localStorage under
 * `storageKey`. Restores it once `ready` (the content has rendered at full
 * height) and saves on scroll, throttled to one write per frame. Returns a
 * callback ref for the scrolling element.
 */
export function useScrollMemory(storageKey: string, ready: boolean) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const restoredKey = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (!element || !ready || restoredKey.current === storageKey) return;
    restoredKey.current = storageKey;
    const saved = Number(localStorage.getItem(storageKey));
    if (saved > 0) element.scrollTop = saved;
  }, [element, ready, storageKey]);

  useLayoutEffect(() => {
    if (!element || !ready) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        localStorage.setItem(storageKey, String(Math.round(element.scrollTop)));
      });
    };
    element.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("scroll", onScroll);
    };
  }, [element, ready, storageKey]);

  return useCallback((node: HTMLElement | null) => setElement(node), []);
}
