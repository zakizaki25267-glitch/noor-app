"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Mic2, Search } from "lucide-react";
import { AYAH_COUNTS, MADANI, SURAH_NAMES } from "@/lib/surahs";
import { toArabicDigits } from "@/lib/time";
import { useSettings } from "./SettingsProvider";

function normalize(s: string) {
  return s
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

export function QuranList() {
  const { settings } = useSettings();
  const [q, setQ] = useState("");

  const items = useMemo(() => {
    const s = normalize(q.trim());
    return SURAH_NAMES.map((name, i) => ({ n: i + 1, name })).filter(
      (x) => !s || normalize(x.name).includes(s) || String(x.n) === s,
    );
  }, [q]);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="arabic-serif text-3xl font-bold text-gold-soft">القرآن الكريم</h1>
        <p className="text-sm text-cream/60">١١٤ سورة · اقرأ واستمع بصوت القارئ الذي تحب</p>
      </header>

      <Link href="/reciters" className="glass flex items-center gap-3 p-4 transition hover:bg-white/10">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold/15 text-gold">
          <Mic2 size={22} />
        </span>
        <span className="flex-1">
          <span className="block text-xs text-cream/60">القارئ الحالي</span>
          <span className="block text-lg font-extrabold">{settings.reciter.reciterName}</span>
          <span className="block text-xs text-gold-soft">{settings.reciter.moshafName}</span>
        </span>
        <span className="btn !py-1.5 text-sm">تغيير</span>
      </Link>

      <div className="relative">
        <Search size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-cream/50" />
        <input className="input !ps-10" placeholder="ابحث عن سورة…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((s) => (
          <Link
            key={s.n}
            href={`/quran/${s.n}`}
            className="glass flex items-center gap-3 p-3.5 transition hover:border-gold/50 hover:bg-white/10"
          >
            <span className="relative grid h-11 w-11 shrink-0 place-items-center">
              <span className="absolute inset-1 rotate-45 rounded-md border border-gold/70" />
              <span className="relative text-sm font-bold text-gold">{toArabicDigits(s.n)}</span>
            </span>
            <span className="flex-1">
              <span className="arabic-serif block text-xl font-bold">{s.name}</span>
              <span className="text-xs text-cream/55">
                {MADANI.has(s.n) ? "مدنية" : "مكية"} · {toArabicDigits(AYAH_COUNTS[s.n - 1])} آية
              </span>
            </span>
          </Link>
        ))}
        {items.length === 0 && <p className="text-cream/60">لا توجد نتائج.</p>}
      </div>
    </div>
  );
}
