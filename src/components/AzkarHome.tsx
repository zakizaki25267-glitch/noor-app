"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, CircleDot, Flame } from "lucide-react";
import { AZKAR } from "@/lib/azkar";
import { load } from "@/lib/storage";
import { toArabicDigits } from "@/lib/time";
import { todayStr } from "@/lib/azkar-progress";

export function AzkarHome() {
  const [info, setInfo] = useState<Record<string, { done: number; total: number; days: number }>>({});

  useEffect(() => {
    const out: Record<string, { done: number; total: number; days: number }> = {};
    for (const c of AZKAR) {
      const rem = load<number[] | null>(`nur.azkar.${c.id}.${todayStr()}`, null);
      const total = c.items.length;
      const done = rem ? rem.filter((n) => n <= 0).length : 0;
      const days = load<string[]>(`nur.azkar.days.${c.id}`, []).length;
      out[c.id] = { done, total, days };
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInfo(out);
  }, []);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="arabic-serif text-3xl font-bold text-gold-soft">الأذكار</h1>
        <p className="text-sm text-cream/60">حصن المسلم – داوم عليها تنل الأجر بإذن الله</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {AZKAR.map((c) => {
          const i = info[c.id];
          const pct = i ? Math.round((i.done / i.total) * 100) : 0;
          return (
            <Link key={c.id} href={`/azkar/${c.id}`} className="glass block p-5 transition hover:border-gold/50 hover:bg-white/10">
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gold/15 text-3xl">{c.emoji}</span>
                <div className="flex-1">
                  <h2 className="arabic-serif text-2xl font-bold">{c.title}</h2>
                  <p className="text-sm text-cream/60">{c.subtitle}</p>
                </div>
                <ChevronLeft className="text-cream/40" />
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-l from-gold-soft to-gold transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-cream/60">
                <span>
                  اليوم: {toArabicDigits(i?.done ?? 0)} / {toArabicDigits(c.items.length)}
                </span>
                {!!i?.days && (
                  <span className="flex items-center gap-1 text-gold">
                    <Flame size={13} /> أتممتها {toArabicDigits(i.days)} يوماً
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      <Link href="/tasbih" className="glass flex items-center gap-4 p-5 transition hover:bg-white/10">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gold/15 text-gold">
          <CircleDot size={28} />
        </span>
        <div className="flex-1">
          <h2 className="arabic-serif text-2xl font-bold">السبحة الإلكترونية</h2>
          <p className="text-sm text-cream/60">عدّاد للتسبيح والاستغفار مع حفظ العدد</p>
        </div>
        <ChevronLeft className="text-cream/40" />
      </Link>
    </div>
  );
}
