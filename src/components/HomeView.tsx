"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  ChevronLeft,
  MapPin,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Headphones,
  type LucideIcon,
} from "lucide-react";
import { NOTIFY_KEYS, type NotifyKey, type PrayerKey } from "@/lib/constants";
import { formatClock, formatCountdown, safeTz, toArabicDigits } from "@/lib/time";
import { load } from "@/lib/storage";
import { surahName } from "@/lib/surahs";
import { usePrayer } from "./PrayerProvider";
import { useSettings } from "./SettingsProvider";
import { usePlayer } from "./PlayerProvider";
import { LocationPicker } from "./LocationPicker";
import { InstallButton } from "./InstallButton";

const ICONS: Record<PrayerKey, LucideIcon> = {
  Fajr: Moon,
  Sunrise: Sunrise,
  Dhuhr: Sun,
  Asr: Sun,
  Maghrib: Sunset,
  Isha: Moon,
};

export function HomeView() {
  const { settings, update, ready } = useSettings();
  const { now, loading, error, hijri, today, next, prev, refresh, notifPermission, requestNotifications, adhanPlaying, stopAdhan } = usePrayer();
  const player = usePlayer();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [lastRead, setLastRead] = useState<{ surah: number; ayah: number } | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLastRead(load<{ surah: number; ayah: number } | null>("nur.lastRead", null));
  }, []);

  const tz = safeTz(settings.location.tz);
  const left = next ? next.at.getTime() - now : 0;
  const span = next && prev ? next.at.getTime() - prev.at.getTime() : 0;
  const progress = span > 0 ? Math.min(100, Math.max(0, ((now - prev!.at.getTime()) / span) * 100)) : 0;

  const hour = ready ? Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date(now))) : 8;
  const morningNow = hour >= 3 && hour < 14;

  const gregorian = new Intl.DateTimeFormat("ar-DZ", { timeZone: tz, day: "numeric", month: "long", year: "numeric" }).format(new Date(now));

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-cream/60">السلام عليكم ورحمة الله 🤍</p>
          {hijri ? (
            <h1 className="arabic-serif text-2xl font-bold text-gold-soft sm:text-3xl">
              {hijri.weekday}، {toArabicDigits(hijri.day)} {hijri.month} {toArabicDigits(hijri.year)} هـ
            </h1>
          ) : (
            <h1 className="arabic-serif text-2xl font-bold text-gold-soft sm:text-3xl">نُور</h1>
          )}
          {hijri && <p className="text-sm text-cream/60">{gregorian}</p>}
        </div>
        <InstallButton />
      </header>

      {/* Hero */}
      <section className="glass relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -start-16 -top-16 h-56 w-56 rounded-full bg-gold/10 blur-3xl" />
        <button
          onClick={() => setPickerOpen(true)}
          className="btn !rounded-full !px-4 !py-1.5 text-sm"
          aria-label="تغيير المنطقة"
        >
          <MapPin size={16} className="text-gold" />
          {settings.location.name}
          <ChevronLeft size={14} className="opacity-60" />
        </button>

        {loading && !next ? (
          <div className="mt-8 space-y-3 animate-pulse">
            <div className="h-6 w-40 rounded bg-white/10" />
            <div className="h-16 w-64 rounded bg-white/10" />
          </div>
        ) : error && !next ? (
          <div className="mt-6 space-y-3">
            <p className="text-lg text-red-200">تعذّر تحميل مواقيت الصلاة. تحقق من الاتصال بالإنترنت.</p>
            <button className="btn btn-gold" onClick={refresh}>
              <RefreshCw size={16} /> إعادة المحاولة
            </button>
          </div>
        ) : next ? (
          <div className="mt-6">
            <p className="text-cream/70">الصلاة القادمة</p>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="arabic-serif text-5xl font-bold text-cream sm:text-6xl">{next.name}</h2>
                <p className="mt-1 text-lg text-gold-soft" dir="ltr" style={{ textAlign: "right" }}>
                  {formatClock(next.at, tz)}
                </p>
              </div>
              <div className="text-end">
                <p className="text-sm text-cream/60">المتبقي</p>
                <p className="font-mono text-4xl font-extrabold tracking-wider text-gold sm:text-5xl" dir="ltr">
                  {formatCountdown(left)}
                </p>
              </div>
            </div>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-l from-gold-soft to-gold transition-all" style={{ width: `${progress}%` }} />
            </div>
            {settings.reminderOn && settings.reminderMin > 0 && (
              <p className="mt-3 flex items-center gap-2 text-sm text-cream/60">
                <BellRing size={15} className="text-gold" /> سيصلك تنبيه قبل الأذان بـ {toArabicDigits(settings.reminderMin)} دقيقة
              </p>
            )}
          </div>
        ) : null}
      </section>

      {adhanPlaying && (
        <button className="btn btn-gold w-full" onClick={stopAdhan}>
          إيقاف الأذان
        </button>
      )}

      {notifPermission === "default" && (
        <section className="glass flex flex-wrap items-center gap-3 p-4">
          <BellRing className="text-gold" />
          <p className="min-w-0 flex-1 text-sm leading-6">
            فعّل الإشعارات ليصلك التذكير قبل الأذان وعند دخول الوقت، وتنبيهات أذكار الصباح والمساء.
          </p>
          <button className="btn btn-gold" onClick={requestNotifications}>
            تفعيل الإشعارات
          </button>
        </section>
      )}

      {/* Times */}
      <section className="glass divide-y divide-white/5 overflow-hidden">
        {today.length === 0 && !loading && <p className="p-5 text-cream/60">لا توجد مواقيت لعرضها.</p>}
        {today.map((p) => {
          const Icon = ICONS[p.key];
          const isNext = next?.key === p.key && next.dayKey === p.dayKey;
          const passed = p.at.getTime() <= now;
          const notifiable = (NOTIFY_KEYS as string[]).includes(p.key);
          const on = notifiable && settings.prayerOn[p.key as NotifyKey];
          return (
            <div
              key={p.key}
              className={`flex items-center gap-4 px-5 py-4 transition ${
                isNext ? "bg-gold/15" : passed ? "opacity-55" : ""
              }`}
            >
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${isNext ? "bg-gold text-ink" : "bg-white/8 text-gold"}`}>
                <Icon size={20} />
              </span>
              <span className={`arabic-serif flex-1 text-2xl font-bold ${isNext ? "text-gold-soft" : ""}`}>{p.name}</span>
              <span className="font-mono text-2xl font-bold tracking-wide" dir="ltr">
                {formatClock(p.at, tz)}
              </span>
              {notifiable ? (
                <button
                  className="btn !rounded-full !p-2.5"
                  aria-label={on ? "إيقاف التنبيه" : "تفعيل التنبيه"}
                  onClick={() => update({ prayerOn: { ...settings.prayerOn, [p.key]: !on } })}
                >
                  {on ? <Bell size={18} className="text-gold" /> : <BellOff size={18} className="text-cream/40" />}
                </button>
              ) : (
                <span className="w-11" />
              )}
            </div>
          );
        })}
      </section>

      {/* Shortcuts */}
      <section className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/azkar/morning"
          className={`glass flex items-center gap-4 p-5 transition hover:bg-white/10 ${morningNow ? "!border-gold/60" : ""}`}
        >
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold/15 text-gold">
            <Sun size={26} />
          </span>
          <span className="flex-1">
            <span className="block text-xl font-extrabold">أذكار الصباح</span>
            <span className="text-sm text-cream/60">{morningNow ? "حان وقتها الآن" : "من الفجر حتى الضحى"}</span>
          </span>
          <ChevronLeft className="text-cream/40" />
        </Link>
        <Link
          href="/azkar/evening"
          className={`glass flex items-center gap-4 p-5 transition hover:bg-white/10 ${!morningNow ? "!border-gold/60" : ""}`}
        >
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold/15 text-gold">
            <Moon size={26} />
          </span>
          <span className="flex-1">
            <span className="block text-xl font-extrabold">أذكار المساء</span>
            <span className="text-sm text-cream/60">{!morningNow ? "حان وقتها الآن" : "من العصر حتى المغرب"}</span>
          </span>
          <ChevronLeft className="text-cream/40" />
        </Link>
        <Link href={lastRead ? `/quran/${lastRead.surah}` : "/quran"} className="glass flex items-center gap-4 p-5 transition hover:bg-white/10">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold/15 text-gold">
            <BookOpen size={26} />
          </span>
          <span className="flex-1">
            <span className="block text-xl font-extrabold">{lastRead ? "تابع القراءة" : "المصحف الشريف"}</span>
            <span className="text-sm text-cream/60">
              {lastRead ? `سورة ${surahName(lastRead.surah)} – آية ${toArabicDigits(lastRead.ayah)}` : "اقرأ واستمع بصوت من تحب"}
            </span>
          </span>
          <ChevronLeft className="text-cream/40" />
        </Link>
        <button
          onClick={() => player.play(player.surah ?? 18)}
          className="glass flex items-center gap-4 p-5 text-start transition hover:bg-white/10"
        >
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold/15 text-gold">
            <Headphones size={26} />
          </span>
          <span className="flex-1">
            <span className="block text-xl font-extrabold">استمع الآن</span>
            <span className="text-sm text-cream/60">{settings.reciter.reciterName}</span>
          </span>
          <Sparkles className="text-gold/70" />
        </button>
      </section>

      <LocationPicker open={pickerOpen} onClose={() => setPickerOpen(false)} />
    </div>
  );
}
