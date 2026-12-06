import { cn } from "@/lib/utils";
import { RefreshCw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

const THRESHOLD = 64;
const MAX_PULL = 96;
const RESISTANCE = 0.5;

/**
 * Touch pull-to-refresh for content inside a tab's scroll container
 * (`[data-scroll-container]` in AppShell). Only engages when that container
 * is scrolled to the very top; otherwise touches scroll normally.
 */
export function PullToRefresh({
  onRefresh,
  refreshing,
  children,
}: {
  onRefresh: () => void;
  refreshing: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pull, setPull] = useState(0);
  const onRefreshRef = useRef(onRefresh);
  const refreshingRef = useRef(refreshing);
  useEffect(() => {
    onRefreshRef.current = onRefresh;
    refreshingRef.current = refreshing;
  });

  useEffect(() => {
    const element = ref.current;
    const scroller = element?.closest<HTMLElement>("[data-scroll-container]");
    if (!element || !scroller) return;

    let startY: number | null = null;
    let distance = 0;

    const onStart = (event: TouchEvent) => {
      startY =
        scroller.scrollTop <= 0 && !refreshingRef.current
          ? event.touches[0].clientY
          : null;
    };
    const onMove = (event: TouchEvent) => {
      if (startY === null) return;
      const dy = event.touches[0].clientY - startY;
      if (dy <= 0) {
        distance = 0;
        setPull(0);
        return;
      }
      // We own this gesture now: stop iOS rubber-banding the page instead.
      if (event.cancelable) event.preventDefault();
      distance = Math.min(dy * RESISTANCE, MAX_PULL);
      setPull(distance);
    };
    const onEnd = () => {
      if (startY !== null && distance >= THRESHOLD) onRefreshRef.current();
      startY = null;
      distance = 0;
      setPull(0);
    };

    element.addEventListener("touchstart", onStart, { passive: true });
    element.addEventListener("touchmove", onMove, { passive: false });
    element.addEventListener("touchend", onEnd);
    element.addEventListener("touchcancel", onEnd);
    return () => {
      element.removeEventListener("touchstart", onStart);
      element.removeEventListener("touchmove", onMove);
      element.removeEventListener("touchend", onEnd);
      element.removeEventListener("touchcancel", onEnd);
    };
  }, []);

  const height = refreshing ? 48 : pull;
  return (
    <div ref={ref}>
      <div
        className={cn(
          "text-muted-foreground flex items-end justify-center overflow-hidden",
          pull === 0 && "transition-[height] duration-200",
        )}
        style={{ height }}
        aria-hidden={!refreshing}
      >
        <RefreshCw
          className={cn("mb-3 size-5", refreshing && "animate-spin")}
          style={
            refreshing
              ? undefined
              : {
                  transform: `rotate(${pull * 3}deg)`,
                  opacity: Math.min(pull / THRESHOLD, 1),
                }
          }
        />
      </div>
      {children}
    </div>
  );
}
