"use client";

import { useEffect, useRef } from "react";

/**
 * Vercel-compatible multi-user synchronization.
 *
 * In-memory SSE event buses do not cross serverless instances. We therefore
 * refresh from PostgreSQL on a short interval (and immediately when the tab
 * becomes visible again). This reliably lets every logged-in user see changes
 * made by others regardless of which Vercel instance handled the write.
 */
export function useRealtime(onEvent: (event: { type: string; data?: unknown }) => void) {
  const callbackRef = useRef(onEvent);
  const runningRef = useRef(false);

  useEffect(() => {
    callbackRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    const runRefresh = async (type = "poll") => {
      if (runningRef.current || document.visibilityState === "hidden") return;
      runningRef.current = true;
      try {
        await callbackRef.current({ type, data: { timestamp: Date.now() } });
      } finally {
        runningRef.current = false;
      }
    };

    const interval = window.setInterval(() => {
      void runRefresh("serverless-poll");
    }, 6_000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void runRefresh("tab-visible");
      }
    };
    const onFocus = () => void runRefresh("window-focus");

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
    };
  }, []);
}
