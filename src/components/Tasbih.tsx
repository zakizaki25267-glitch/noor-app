"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { load, save } from "@/lib/storage";
import { vibrate } from "@/lib/sound";
import { toArabicDigits } from "@/lib/time";

const PRESETS = ["سُبْحَانَ اللَّهِ", "الْحَمْدُ لِلَّهِ", "اللَّهُ أَكْبَرُ", "لَا إِلَهَ إِلَّا اللَّهُ", "أَسْتَغْفِرُ اللَّهَ", "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ", "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ"];
const TARGETS = [33, 99, 100, 1000, 0];

type State = { count: number; total: number; preset: number; target: number };

export function Tasbih() {
  const [s, setS] = useState<State>({ count: 0, total: 0, preset: 0, target: 33 });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setS((prev) => ({ ...prev, ...load<Partial<State>>("nur.tasbih", {}) }));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) save("nur.tasbih", s);
  }, [s, ready]);

  const tap = () => {
    setS((p) => {
      const count = p.count + 1;
      if (p.target > 0 && count === p.target) vibrate([60, 50, 60]);
      else vibrate(10);
      return { ...p, count, total: p.total + 1 };
    });
  };

  const pct = s.target > 0 ? Math.min(100, (s.count / s.target) * 100) : 0;
  const r = 130;
  const c = 2 * Math.PI * r;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="arabic-serif text-3xl font-bold text-gold-soft">السبحة</h1>
        <p className="text-sm text-cream/60">إجمالي ما سبّحتَ: {toArabicDigits(s.total)}</p>
      </header>

      <div className="scroll-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {PRESETS.map((p, i) => (
          <button
            key={p}
            onClick={() => setS({ ...s, preset: i, count: 0 })}
            className={`btn shrink-0 !py-1.5 text-sm ${s.preset === i ? "btn-gold" : ""}`}
          >
            {p}
          </button>
        ))}
      </div>

      <p className="arabic-serif text-center text-3xl font-bold leading-relaxed">{PRESETS[s.preset]}</p>

      <div className="flex justify-center">
        <button onClick={tap} className="relative grid h-72 w-72 place-items-center rounded-full active:scale-[0.98]" aria-label="سبّح">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 300 300">
            <circle cx="150" cy="150" r={r} fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
            <circle
              cx="150"
              cy="150"
              r={r}
              fill="none"
              stroke="#e3b94f"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c - (c * pct) / 100}
              style={{ transition: "stroke-dashoffset 0.2s" }}
            />
          </svg>
          <span className="relative text-center">
            <span className="block text-7xl font-extrabold text-gold-soft">{toArabicDigits(s.count)}</span>
            <span className="text-sm text-cream/60">{s.target > 0 ? `من ${toArabicDigits(s.target)}` : "بلا حدّ"}</span>
          </span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {TARGETS.map((t) => (
          <button key={t} className={`btn !py-1.5 text-sm ${s.target === t ? "btn-gold" : ""}`} onClick={() => setS({ ...s, target: t })}>
            {t === 0 ? "مفتوح" : toArabicDigits(t)}
          </button>
        ))}
        <button className="btn !py-1.5 text-sm" onClick={() => setS({ ...s, count: 0 })}>
          <RotateCcw size={15} /> تصفير
        </button>
      </div>
    </div>
  );
}
