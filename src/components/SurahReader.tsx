"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Minus, Pause, Play, Plus, RefreshCw } from "lucide-react";
import { AYAH_COUNTS, MADANI, surahName } from "@/lib/surahs";
import { load, save } from "@/lib/storage";
import { toArabicDigits } from "@/lib/time";
import { useSettings } from "./SettingsProvider";
import { usePlayer } from "./PlayerProvider";

type Ayah = { n: number; text: string; juz: number; page: number };

const BASMALA_WORDS = 4;

export function SurahReader({ id }: { id: number }) {
  const { settings, update } = useSettings();
  const player = usePlayer();
  const [ayahs, setAyahs] = useState<Ayah[] | null>(null);
  const [error, setError] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAyahs(null);
    setError(false);
    (async () => {
      try {
        const cacheKey = `nur.surah.${id}`;
        const cached = load<Ayah[] | null>(cacheKey, null);
        if (cached) {
          if (!cancelled) setAyahs(cached);
          return;
        }
        const r = await fetch(`/api/surah/${id}`);
        if (!r.ok) throw new Error("bad");
        const j = (await r.json()) as { ayahs: Ayah[] };
        if (!cancelled) setAyahs(j.ayahs);
        // keep up to a handful of surahs cached for offline reading
        save(cacheKey, j.ayahs);
      } catch {
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, tick]);

  useEffect(() => {
    const lr = load<{ surah: number; ayah: number } | null>("nur.lastRead", null);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActive(lr && lr.surah === id ? lr.ayah : null);
    if (!lr || lr.surah !== id) save("nur.lastRead", { surah: id, ayah: 1 });
  }, [id]);

  const view = useMemo(() => {
    if (!ayahs) return null;
    return ayahs.map((a) => {
      let text = a.text;
      if (a.n === 1 && id !== 1 && id !== 9) {
        text = text.split(/\s+/).slice(BASMALA_WORDS).join(" ");
      }
      return { ...a, text };
    });
  }, [ayahs, id]);

  const isThis = player.surah === id;
  const thisPlaying = isThis && player.playing;
  const size = settings.quranFontSize;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Link href="/quran" className="btn !py-1.5 text-sm">
          <ChevronRight size={16} /> الفهرس
        </Link>
        <div className="flex items-center gap-1">
          <button className="btn !p-2" onClick={() => update({ quranFontSize: Math.max(20, size - 2) })} aria-label="تصغير الخط">
            <Minus size={18} />
          </button>
          <span className="w-10 text-center text-sm text-cream/60">{toArabicDigits(size)}</span>
          <button className="btn !p-2" onClick={() => update({ quranFontSize: Math.min(64, size + 2) })} aria-label="تكبير الخط">
            <Plus size={18} />
          </button>
        </div>
      </div>

      {/* Surah header */}
      <header className="glass relative overflow-hidden p-6 text-center">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-transparent via-gold to-transparent" />
        <p className="text-sm text-gold">{MADANI.has(id) ? "مدنية" : "مكية"} · {toArabicDigits(AYAH_COUNTS[id - 1])} آية</p>
        <h1 className="arabic-serif my-1 text-4xl font-bold text-gold-soft sm:text-5xl">سورة {surahName(id)}</h1>
        <p className="text-sm text-cream/60">بصوت {settings.reciter.reciterName}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            className="btn btn-gold"
            onClick={() => {
              if (isThis) player.toggle();
              else player.play(id);
            }}
          >
            {isThis && player.buffering ? (
              <Loader2 size={18} className="animate-spin" />
            ) : thisPlaying ? (
              <Pause size={18} />
            ) : (
              <Play size={18} />
            )}
            {thisPlaying ? "إيقاف مؤقت" : "استمع للسورة"}
          </button>
          <Link href="/reciters" className="btn">
            تغيير القارئ
          </Link>
        </div>
      </header>

      {/* Text */}
      <article className="glass p-5 sm:p-8">
        {id !== 1 && id !== 9 && (
          <p className="quran mb-4 text-center text-gold-soft" style={{ fontSize: size + 4 }}>
            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </p>
        )}
        {!view && !error && (
          <div className="flex items-center justify-center gap-2 py-16 text-cream/60">
            <Loader2 className="animate-spin" /> جاري تحميل السورة…
          </div>
        )}
        {error && (
          <div className="py-12 text-center">
            <p className="mb-3 text-red-200">تعذّر تحميل نص السورة. تحقق من الاتصال.</p>
            <button className="btn btn-gold" onClick={() => setTick((t) => t + 1)}>
              <RefreshCw size={16} /> إعادة المحاولة
            </button>
          </div>
        )}
        {view && (
          <div className="quran" style={{ fontSize: size }}>
            {view.map((a) => (
              <span key={a.n}>
                <span
                  className={`ayah ${active === a.n ? "active" : ""}`}
                  onClick={() => {
                    setActive(a.n);
                    save("nur.lastRead", { surah: id, ayah: a.n });
                  }}
                >
                  {a.text}
                </span>
                <span className="ayah-mark">{toArabicDigits(a.n)}</span>{" "}
              </span>
            ))}
          </div>
        )}
        {view && <p className="mt-6 text-center text-xs text-cream/40">اضغط على أي آية لحفظ موضع القراءة</p>}
      </article>

      <div className="flex justify-between gap-3">
        {id < 114 ? (
          <Link href={`/quran/${id + 1}`} className="btn">
            <ChevronRight size={18} /> سورة {surahName(id + 1)}
          </Link>
        ) : (
          <span />
        )}
        {id > 1 ? (
          <Link href={`/quran/${id - 1}`} className="btn">
            سورة {surahName(id - 1)} <ChevronLeft size={18} />
          </Link>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}
