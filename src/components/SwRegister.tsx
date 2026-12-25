"use client";

import { useEffect } from "react";
import { useSettings } from "./SettingsProvider";

/** Registers the service worker (PWA) and optionally keeps the screen awake (useful for TV). */
export function SwRegister() {
  const { settings } = useSettings();

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!settings.keepAwake || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      try {
        if (document.visibilityState === "visible") {
          const l = await navigator.wakeLock.request("screen");
          if (cancelled) void l.release();
          else lock = l;
        }
      } catch {
        /* ignore */
      }
    };
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, [settings.keepAwake]);

  return null;
}
