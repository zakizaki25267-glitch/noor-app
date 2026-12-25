"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, RotateCcw } from "lucide-react";
import { getCategory } from "@/lib/azkar";
import { load, save } from "@/lib/storage";
import { vibrate } from "@/lib/sound";
import { toArabicDigits } from "@/lib/time";
import { todayStr } from "@/lib/azkar-progress";

export function AzkarReader({ id }: { id: string }) {
  const cat = getCategory(id)!;
  const key = `nur.azkar.${id}.${todayStr()}`;
  const [remaining, setRemaining] = useState<number[]>(() => cat.items.map((i) => i.count));
  const [loaded, setLoaded] = useState(false);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const stored = load<number[] | null>(key, null);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored && stored.length === cat.items.length) setRemaining(stored);
    setLoaded(true);
  }, [key, cat.items.length]);

  const done = useMemo(() => remaining.filter((n) => n <= 0).length, [remaining]);
  const total = cat.items.length;
  const finished = done === total;
  const pct = Math.round((done / total) * 100);

  useEffect(() => {
    if (!loaded) return;
    save(key, remaining);
    if (finished) {
      const dk = `nur.azkar.days.${id}`;
      const days = load<string[]>(dk, []);
      const t = todayStr();
      if (!days.includes(t)) save(dk, [...days, t].slice(-400));
    }
  }, [remaining, loaded, key, finished, id]);

  const tap = (i: number) => {
    if (remaining[i] <= 0) return;
    const next = [...remaining];
    next[i] -= 1;
    setRemaining(next);
    if (next[i] <= 0) {
      vibrate(40);
      const nextIdx = next.findIndex((n, k) => k > i && n > 0);
      if (nextIdx >= 0) {
        setTimeout(() => refs.current[nextIdx]?.scrollIntoView({ behavior: "smooth", block: "center" }), 250);
      }
    } else {
      vibrate(8);
    }
  };

  const reset = () => setRemaining(cat.items.map((i) => i.count));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Link href="/azkar" className="btn !py-1.5 text-sm">
          <ChevronRight size={16} /> الأذكار
        </Link>
        <button className="btn !py-1.5 text-sm" onClick={reset}>
          <RotateCcw size={15} /> إعادة
        </button>
      </div>

      <header className="glass p-5 text-center">
        <div className="text-4xl">{cat.emoji}</div>
        <h1 className="arabic-serif mt-1 text-3xl font-bold text-gold-soft">{cat.title}</h1>
        <p className="text-sm text-cream/60">{cat.subtitle}</p>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-l from-gold-soft to-gold transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-sm text-cream/70">
          {toArabicDigits(done)} من {toArabicDigits(total)} · {toArabicDigits(pct)}٪
        </p>
      </header>

      {finished && (
        <div className="glass-strong rounded-2xl p-5 text-center">
          <p className="arabic-serif text-2xl font-bold text-gold-soft">أتممتَ {cat.title} 🤍</p>
          <p className="mt-1 text-cream/80">تقبّل الله منك، وكتب لك الأجر وحفظك بحفظه.</p>
        </div>
      )}

      <div className="space-y-4">
        {cat.items.map((z, i) => {
          const left = remaining[i];
          const isDone = left <= 0;
          return (
            <button
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              onClick={() => tap(i)}
              disabled={isDone}
              className={`glass block w-full p-5 text-start transition active:scale-[0.99] ${
                isDone ? "opacity-45" : "hover:border-gold/50"
              }`}
            >
              {z.note && <span className="mb-2 inline-block rounded-full bg-gold/15 px-3 py-0.5 text-xs font-bold text-gold">{z.note}</span>}
              <p className="arabic-serif text-2xl leading-[2.1] sm:text-[1.7rem]">{z.text}</p>
              {z.virtue && <p className="mt-3 border-t border-white/10 pt-3 text-sm leading-7 text-cream/60">{z.virtue}</p>}
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm text-cream/60">التكرار: {toArabicDigits(z.count)}</span>
                <span
                  className={`grid h-14 min-w-14 place-items-center rounded-full px-3 text-xl font-extrabold ${
                    isDone ? "bg-emerald-500/30 text-emerald-200" : "bg-gradient-to-br from-gold-soft to-gold text-ink"
                  }`}
                >
                  {isDone ? <Check size={26} /> : toArabicDigits(left)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
