"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { NOTIFY_KEYS, PRAYERS, PRAYER_NAME, type NotifyKey, type PrayerKey } from "@/lib/constants";
import { load, save } from "@/lib/storage";
import { chime, vibrate } from "@/lib/sound";
import { scheduleNative } from "@/lib/native-alerts";
import { addDays, parseHm, safeTz, todayInTz, ymdApi, ymdKey, zonedToDate, type Ymd } from "@/lib/time";
import { useSettings, type AdhanSound } from "./SettingsProvider";

export type Hijri = { day: string; month: string; year: string; weekday: string };
type DayData = { key: string; timings: Record<PrayerKey, string>; hijri: Hijri };
export type PrayerTime = { key: PrayerKey; name: string; at: Date; dayKey: string };

export type AlertState = {
  id: string;
  kind: "reminder" | "adhan" | "azkar";
  title: string;
  body: string;
  href?: string;
  blocked?: boolean;
};

type Ctx = {
  now: number;
  loading: boolean;
  error: boolean;
  hijri: Hijri | null;
  today: PrayerTime[];
  next: PrayerTime | null;
  prev: PrayerTime | null;
  refresh: () => void;
  alert: AlertState | null;
  dismissAlert: () => void;
  adhanPlaying: boolean;
  playAdhanNow: () => void;
  stopAdhan: () => void;
  test: (kind: "adhan" | "reminder") => void;
  notifPermission: NotificationPermission | "unsupported";
  requestNotifications: () => Promise<void>;
};

const PrayerCtx = createContext<Ctx | null>(null);

const adhanSrc: Record<Exclude<AdhanSound, "chime" | "silent">, string> = {
  adhan1: "/audio/adhan1.mp3",
  adhan2: "/audio/adhan2.mp3",
};

async function showNotification(title: string, body: string, tag: string, url: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const options = {
    body,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag,
    dir: "rtl",
    lang: "ar",
    vibrate: [250, 120, 250],
    renotify: true,
    data: { url },
  } as NotificationOptions;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.showNotification(title, options);
      return;
    }
    new Notification(title, options);
  } catch {
    /* ignore */
  }
}

async function fetchDay(
  v: Ymd,
  lat: number,
  lon: number,
  tz: string,
  method: number,
  school: number,
): Promise<DayData | null> {
  const dayKey = ymdKey(v);
  const cacheKey = `pt:${lat.toFixed(3)},${lon.toFixed(3)}:${method}:${school}:${dayKey}`;
  const cached = load<DayData | null>(cacheKey, null);
  if (cached) return cached;
  try {
    const r = await fetch(
      `/api/prayer?lat=${lat}&lon=${lon}&method=${method}&school=${school}&tz=${encodeURIComponent(tz)}&date=${ymdApi(v)}`,
    );
    if (!r.ok) return null;
    const j = (await r.json()) as { timings: Record<PrayerKey, string>; hijri: Hijri };
    const data: DayData = { key: dayKey, timings: j.timings, hijri: j.hijri };
    save(cacheKey, data);
    return data;
  } catch {
    return null;
  }
}

function pruneCache(todayKey: string) {
  try {
    const rm: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("pt:")) {
        const day = k.slice(-10);
        if (day < todayKey) rm.push(k);
      }
    }
    rm.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

type Ev = { id: string; kind: "reminder" | "adhan" | "azkar"; start: number; end: number; prayer: PrayerKey; at: number; extra?: "morning" | "evening" };

export function PrayerProvider({ children }: { children: ReactNode }) {
  const { settings, ready } = useSettings();
  const [now, setNow] = useState(() => Date.now());
  const [days, setDays] = useState<DayData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);
  const [alert, setAlert] = useState<AlertState | null>(null);
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | "unsupported">("default");
  const adhanRef = useRef<HTMLAudioElement | null>(null);
  const fired = useRef<Set<string>>(new Set());

  const { location, method, school } = settings;
  const tz = safeTz(location.tz);

  // ticking clock
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // restore fired events + permission state
  useEffect(() => {
    fired.current = new Set(load<string[]>("nur.fired", []));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNotifPermission(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
  }, []);

  const todayKey = ymdKey(todayInTz(new Date(now), tz));

  // load prayer times (today + tomorrow)
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      const [y, m, d] = todayKey.split("-").map(Number);
      const base: Ymd = { y, m, d };
      const out: DayData[] = [];
      for (const v of [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(base, i))) {
        const day = await fetchDay(v, location.lat, location.lon, tz, method, school);
        if (day) out.push(day);
      }
      if (cancelled) return;
      setDays(out);
      setError(out.length === 0);
      setLoading(false);
      pruneCache(todayKey);
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, todayKey, location.lat, location.lon, tz, method, school, reload]);

  const refresh = useCallback(() => {
    setLoading(true);
    setReload((n) => n + 1);
  }, []);

  const all = useMemo<PrayerTime[]>(() => {
    const out: PrayerTime[] = [];
    for (const day of days) {
      const [y, m, d] = day.key.split("-").map(Number);
      for (const p of PRAYERS) {
        const hm = parseHm(day.timings[p.key] ?? "");
        if (!hm) continue;
        out.push({ key: p.key, name: p.name, at: zonedToDate(y, m, d, hm[0], hm[1], tz), dayKey: day.key });
      }
    }
    return out.sort((a, b) => a.at.getTime() - b.at.getTime());
  }, [days, tz]);

  const today = useMemo(() => all.filter((p) => p.dayKey === todayKey), [all, todayKey]);
  const next = useMemo(() => all.find((p) => p.at.getTime() > now) ?? null, [all, now]);
  const prev = useMemo(() => {
    let r: PrayerTime | null = null;
    for (const p of all) if (p.at.getTime() <= now) r = p;
    return r;
  }, [all, now]);
  const hijri = days.find((d) => d.key === todayKey)?.hijri ?? days[0]?.hijri ?? null;

  // ---- audio helpers
  const stopAdhan = useCallback(() => {
    const a = adhanRef.current;
    if (a) {
      a.pause();
      a.currentTime = 0;
    }
    setAdhanPlaying(false);
  }, []);

  const playAdhanFile = useCallback(
    async (sound: AdhanSound): Promise<boolean> => {
      if (sound === "silent") return true;
      if (sound === "chime") {
        chime(2);
        return true;
      }
      stopAdhan();
      const a = new Audio(adhanSrc[sound]);
      adhanRef.current = a;
      a.onended = () => setAdhanPlaying(false);
      window.dispatchEvent(new Event("nur:adhan-start"));
      try {
        await a.play();
        setAdhanPlaying(true);
        return true;
      } catch {
        return false;
      }
    },
    [stopAdhan],
  );

  const playAdhanNow = useCallback(() => {
    void playAdhanFile(settings.adhanSound === "silent" ? "adhan1" : settings.adhanSound).then((ok) => {
      if (ok) setAlert((a) => (a ? { ...a, blocked: false } : a));
    });
  }, [playAdhanFile, settings.adhanSound]);

  // ---- scheduled events
  const events = useMemo<Ev[]>(() => {
    const out: Ev[] = [];
    const min = settings.reminderMin;
    for (const p of all) {
      const at = p.at.getTime();
      const id = `${p.dayKey}:${p.key}`;
      if ((NOTIFY_KEYS as string[]).includes(p.key) && settings.prayerOn[p.key as NotifyKey]) {
        if (settings.reminderOn && min > 0) {
          out.push({ id: `${id}:r`, kind: "reminder", start: at - min * 60000, end: at, prayer: p.key, at });
        }
        if (settings.adhanOn) {
          out.push({ id: `${id}:a`, kind: "adhan", start: at, end: at + 120000, prayer: p.key, at });
        }
      }
      if (p.key === "Fajr" && settings.azkarMorningOn) {
        const s = at + settings.azkarOffsetMin * 60000;
        out.push({ id: `${id}:z`, kind: "azkar", start: s, end: s + 30 * 60000, prayer: p.key, at: s, extra: "morning" });
      }
      if (p.key === "Asr" && settings.azkarEveningOn) {
        const s = at + settings.azkarOffsetMin * 60000;
        out.push({ id: `${id}:z`, kind: "azkar", start: s, end: s + 30 * 60000, prayer: p.key, at: s, extra: "evening" });
      }
    }
    return out;
  }, [all, settings]);

  // APK: hand the coming week to Android so alerts fire with the app closed
  useEffect(() => {
    if (!ready || events.length === 0) return;
    void scheduleNative(
      events
        .filter((e) => e.start > Date.now())
        .map((e) => ({
          at: e.start,
          adhan: e.kind === "adhan" && settings.adhanSound.startsWith("adhan"),
          title:
            e.kind === "adhan"
              ? `حان الآن موعد أذان ${PRAYER_NAME[e.prayer]}`
              : e.kind === "reminder"
                ? `اقترب أذان ${PRAYER_NAME[e.prayer]}`
                : e.extra === "morning"
                  ? "أذكار الصباح"
                  : "أذكار المساء",
          body: location.name,
        })),
    );
  }, [events, ready, location.name, settings.adhanSound]);

  useEffect(() => {
    if (!ready || events.length === 0) return;
    for (const ev of events) {
      if (now < ev.start || now >= ev.end || fired.current.has(ev.id)) continue;
      fired.current.add(ev.id);
      save("nur.fired", Array.from(fired.current).slice(-80));

      const name = PRAYER_NAME[ev.prayer];
      const place = location.name;
      if (ev.kind === "reminder") {
        const left = Math.max(1, Math.round((ev.at - now) / 60000));
        const title = `اقترب أذان ${name}`;
        const body = `بقي ${left === 1 ? "أقل من دقيقة" : `${left} دقائق`} على أذان ${name} – ${place}. تهيّأ للصلاة 🤍`;
        chime(1);
        vibrate([200, 100, 200]);
        setAlert({ id: ev.id, kind: "reminder", title, body });
        void showNotification(title, body, ev.id, "/");
      } else if (ev.kind === "adhan") {
        const title = `حان الآن موعد أذان ${name}`;
        const body = `حسب توقيت ${place} – حيّ على الصلاة`;
        vibrate([400, 150, 400, 150, 400]);
        setAlert({ id: ev.id, kind: "adhan", title, body });
        void showNotification(title, body, ev.id, "/");
        // In the APK the Android notification already plays the adhan, even while the app is open.
        if (settings.adhanSound.startsWith("adhan") && localStorage.getItem("nur.native") === "1") {
          window.dispatchEvent(new Event("nur:adhan-start"));
        } else {
          void playAdhanFile(settings.adhanSound).then((ok) => {
            if (!ok) setAlert({ id: ev.id, kind: "adhan", title, body, blocked: true });
          });
        }
      } else {
        const morning = ev.extra === "morning";
        const title = morning ? "أذكار الصباح" : "أذكار المساء";
        const body = morning ? "ابدأ يومك بذكر الله ☀️ اضغط لقراءة أذكار الصباح" : "اختم نهارك بذكر الله 🌙 اضغط لقراءة أذكار المساء";
        const href = morning ? "/azkar/morning" : "/azkar/evening";
        setAlert({ id: ev.id, kind: "azkar", title, body, href });
        void showNotification(title, body, ev.id, href);
      }
    }
  }, [now, events, ready, location.name, settings.adhanSound, playAdhanFile]);

  const test = useCallback(
    (kind: "adhan" | "reminder") => {
      const name = next ? next.name : "الظهر";
      if (kind === "reminder") {
        const title = `اقترب أذان ${name}`;
        const body = `بقي ${settings.reminderMin} دقائق على الأذان (تجربة)`;
        chime(1);
        vibrate([200, 100, 200]);
        setAlert({ id: "test-r", kind: "reminder", title, body });
        void showNotification(title, body, "test", "/");
      } else {
        const title = `حان الآن موعد أذان ${name}`;
        const body = "هذه تجربة للأذان";
        setAlert({ id: "test-a", kind: "adhan", title, body });
        void showNotification(title, body, "test", "/");
        void playAdhanFile(settings.adhanSound === "silent" ? "adhan1" : settings.adhanSound).then((ok) => {
          if (!ok) setAlert({ id: "test-a", kind: "adhan", title, body, blocked: true });
        });
      }
    },
    [next, settings.reminderMin, settings.adhanSound, playAdhanFile],
  );

  const requestNotifications = useCallback(async () => {
    if (typeof Notification === "undefined") return;
    const p = await Notification.requestPermission();
    setNotifPermission(p);
  }, []);

  const dismissAlert = useCallback(() => {
    setAlert(null);
  }, []);

  // auto-dismiss reminder/azkar banners
  useEffect(() => {
    if (!alert || alert.kind === "adhan") return;
    const t = setTimeout(() => setAlert(null), 25000);
    return () => clearTimeout(t);
  }, [alert]);

  const value: Ctx = {
    now,
    loading,
    error,
    hijri,
    today,
    next,
    prev,
    refresh,
    alert,
    dismissAlert,
    adhanPlaying,
    playAdhanNow,
    stopAdhan,
    test,
    notifPermission,
    requestNotifications,
  };
  return <PrayerCtx.Provider value={value}>{children}</PrayerCtx.Provider>;
}

export function usePrayer() {
  const c = useContext(PrayerCtx);
  if (!c) throw new Error("usePrayer outside provider");
  return c;
}
