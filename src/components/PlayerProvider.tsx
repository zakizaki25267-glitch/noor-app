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
import { pad3 } from "@/lib/time";
import { surahName } from "@/lib/surahs";
import { load, save } from "@/lib/storage";
import { useSettings, type ReciterSel } from "./SettingsProvider";

type Ctx = {
  surah: number | null;
  reciter: ReciterSel;
  playing: boolean;
  buffering: boolean;
  current: number;
  duration: number;
  play: (surah: number, reciter?: ReciterSel) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (t: number) => void;
  stop: () => void;
};

const PlayerCtx = createContext<Ctx | null>(null);

export function availableSurahs(r: ReciterSel): number[] {
  if (r.surahs === "all") return Array.from({ length: 114 }, (_, i) => i + 1);
  return r.surahs
    .split(",")
    .map(Number)
    .filter((n) => n >= 1 && n <= 114)
    .sort((a, b) => a - b);
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const [surah, setSurah] = useState<number | null>(null);
  const [playingReciter, setPlayingReciter] = useState<ReciterSel | null>(null);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const surahRef = useRef<number | null>(null);
  const reciterRef = useRef<ReciterSel | null>(null);

  const reciter = playingReciter ?? settings.reciter;

  const stepRef = useRef<(dir: 1 | -1, auto: boolean) => void>(() => {});

  const play = useCallback(
    (n: number, r?: ReciterSel) => {
      const a = audioRef.current;
      if (!a) return;
      const rec = r ?? reciterRef.current ?? settings.reciter;
      const list = availableSurahs(rec);
      if (list.length === 0) return;
      let target = n;
      if (!list.includes(n)) target = list.find((x) => x >= n) ?? list[0];
      surahRef.current = target;
      reciterRef.current = rec;
      setSurah(target);
      setPlayingReciter(rec);
      setCurrent(0);
      setDuration(0);
      a.src = `${rec.server}${pad3(target)}.mp3`;
      setBuffering(true);
      void a.play().catch(() => setBuffering(false));
      save("nur.lastPlayed", { surah: target });
    },
    [settings.reciter],
  );

  // keep ref in sync when the user changes the default reciter and nothing is playing
  useEffect(() => {
    if (surahRef.current === null) reciterRef.current = settings.reciter;
  }, [settings.reciter]);

  useEffect(() => {
    stepRef.current = (dir, auto) => {
      const rec = reciterRef.current;
      const cur = surahRef.current;
      if (!rec || cur === null) return;
      const list = availableSurahs(rec);
      const idx = list.indexOf(cur);
      const target = list[idx + dir];
      if (target === undefined) {
        if (auto) {
          setPlaying(false);
        }
        return;
      }
      play(target, rec);
    };
  }, [play]);

  useEffect(() => {
    const a = new Audio();
    a.preload = "none";
    audioRef.current = a;
    const onTime = () => setCurrent(a.currentTime);
    const onMeta = () => setDuration(isFinite(a.duration) ? a.duration : 0);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onWaiting = () => setBuffering(true);
    const onPlaying = () => setBuffering(false);
    const onEnded = () => stepRef.current(1, true);
    const onErr = () => setBuffering(false);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("durationchange", onMeta);
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    a.addEventListener("waiting", onWaiting);
    a.addEventListener("playing", onPlaying);
    a.addEventListener("ended", onEnded);
    a.addEventListener("error", onErr);
    const onAdhan = () => a.pause();
    window.addEventListener("nur:adhan-start", onAdhan);
    return () => {
      a.pause();
      a.src = "";
      window.removeEventListener("nur:adhan-start", onAdhan);
    };
  }, []);

  const toggle = useCallback(() => {
    const a = audioRef.current;
    if (!a || surahRef.current === null) return;
    if (a.paused) void a.play().catch(() => {});
    else a.pause();
  }, []);

  const next = useCallback(() => stepRef.current(1, false), []);
  const prev = useCallback(() => stepRef.current(-1, false), []);
  const seek = useCallback((t: number) => {
    const a = audioRef.current;
    if (a && isFinite(t)) a.currentTime = t;
  }, []);
  const stop = useCallback(() => {
    const a = audioRef.current;
    if (a) {
      a.pause();
      a.removeAttribute("src");
      a.load();
    }
    surahRef.current = null;
    setSurah(null);
    setPlaying(false);
    setCurrent(0);
    setDuration(0);
  }, []);

  // APK: a foreground service keeps recitation alive in the background
  useEffect(() => {
    const bg = (window as unknown as { NoorBg?: { start: () => void; stop: () => void } }).NoorBg;
    if (surah === null) bg?.stop();
    else bg?.start();
  }, [surah]);

  // Media Session (lock-screen / notification / TV remote controls)
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    if (surah === null) {
      ms.metadata = null;
      return;
    }
    ms.metadata = new MediaMetadata({
      title: `سورة ${surahName(surah)}`,
      artist: reciter.reciterName,
      album: "نور – القرآن الكريم",
      artwork: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
    });
    ms.setActionHandler("play", () => void audioRef.current?.play());
    ms.setActionHandler("pause", () => audioRef.current?.pause());
    ms.setActionHandler("nexttrack", () => stepRef.current(1, false));
    ms.setActionHandler("previoustrack", () => stepRef.current(-1, false));
  }, [surah, reciter.reciterName]);

  const value = useMemo<Ctx>(
    () => ({ surah, reciter, playing, buffering, current, duration, play, toggle, next, prev, seek, stop }),
    [surah, reciter, playing, buffering, current, duration, play, toggle, next, prev, seek, stop],
  );
  return <PlayerCtx.Provider value={value}>{children}</PlayerCtx.Provider>;
}

export function usePlayer() {
  const c = useContext(PlayerCtx);
  if (!c) throw new Error("usePlayer outside provider");
  return c;
}

export function lastPlayedSurah(): number | null {
  return load<{ surah: number } | null>("nur.lastPlayed", null)?.surah ?? null;
}
