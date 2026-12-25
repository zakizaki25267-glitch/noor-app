"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_LOCATION, type Loc, type NotifyKey } from "@/lib/constants";
import { load, save } from "@/lib/storage";

export type ReciterSel = {
  reciterId: number;
  reciterName: string;
  moshafId: number;
  moshafName: string;
  server: string;
  surahs: string; // "all" or comma separated list
};

export type AdhanSound = "adhan1" | "adhan2" | "chime" | "silent";

export type Settings = {
  location: Loc;
  method: number;
  school: 0 | 1;
  reminderOn: boolean;
  reminderMin: number;
  adhanOn: boolean;
  adhanSound: AdhanSound;
  prayerOn: Record<NotifyKey, boolean>;
  azkarMorningOn: boolean;
  azkarEveningOn: boolean;
  azkarOffsetMin: number;
  reciter: ReciterSel;
  quranFontSize: number;
  keepAwake: boolean;
};

export const DEFAULT_RECITER: ReciterSel = {
  reciterId: 123,
  reciterName: "مشاري العفاسي",
  moshafId: 123,
  moshafName: "حفص عن عاصم - مرتل",
  server: "https://cdn.mp3quran.net/audio/mishary-alafasy/r1/",
  surahs: "all",
};

export const DEFAULT_SETTINGS: Settings = {
  location: DEFAULT_LOCATION,
  method: 19,
  school: 0,
  reminderOn: true,
  reminderMin: 2,
  adhanOn: true,
  adhanSound: "adhan1",
  prayerOn: { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true },
  azkarMorningOn: true,
  azkarEveningOn: true,
  azkarOffsetMin: 20,
  reciter: DEFAULT_RECITER,
  quranFontSize: 30,
  keepAwake: false,
};

type Ctx = {
  settings: Settings;
  ready: boolean;
  update: (patch: Partial<Settings>) => void;
};

const SettingsCtx = createContext<Ctx | null>(null);
const KEY = "nur.settings.v1";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = load<Partial<Settings>>(KEY, {});
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings({
      ...DEFAULT_SETTINGS,
      ...stored,
      prayerOn: { ...DEFAULT_SETTINGS.prayerOn, ...(stored.prayerOn ?? {}) },
    });
    setReady(true);
  }, []);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      save(KEY, next);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ settings, ready, update }), [settings, ready, update]);
  return <SettingsCtx.Provider value={value}>{children}</SettingsCtx.Provider>;
}

export function useSettings() {
  const c = useContext(SettingsCtx);
  if (!c) throw new Error("useSettings outside provider");
  return c;
}
