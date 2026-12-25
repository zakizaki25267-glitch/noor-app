"use client";

import Link from "next/link";
import { Loader2, Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { surahName } from "@/lib/surahs";

function fmt(t: number) {
  if (!isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function MiniPlayer() {
  const p = usePlayer();
  if (p.surah === null) return null;
  return (
    <div className="glass-strong fixed inset-x-2 bottom-[4.9rem] z-40 rounded-2xl p-3 shadow-2xl lg:inset-x-auto lg:bottom-4 lg:start-72 lg:end-8">
      <div className="flex items-center gap-3">
        <Link href={`/quran/${p.surah}`} className="min-w-0 flex-1">
          <div className="arabic-serif truncate text-lg font-bold text-gold-soft">سورة {surahName(p.surah)}</div>
          <div className="truncate text-xs text-cream/70">{p.reciter.reciterName}</div>
        </Link>
        <button className="btn !p-2" onClick={p.prev} aria-label="السابقة">
          <SkipForward size={20} />
        </button>
        <button className="btn btn-gold !rounded-full !p-3" onClick={p.toggle} aria-label="تشغيل / إيقاف">
          {p.buffering ? <Loader2 size={22} className="animate-spin" /> : p.playing ? <Pause size={22} /> : <Play size={22} />}
        </button>
        <button className="btn !p-2" onClick={p.next} aria-label="التالية">
          <SkipBack size={20} />
        </button>
        <button className="btn !p-2" onClick={p.stop} aria-label="إغلاق">
          <X size={18} />
        </button>
      </div>
      <div className="mt-2 flex items-center gap-2 text-[11px] text-cream/70" dir="ltr">
        <span className="w-9 text-right">{fmt(p.current)}</span>
        <input
          type="range"
          min={0}
          max={p.duration || 1}
          step={1}
          value={Math.min(p.current, p.duration || 1)}
          onChange={(e) => p.seek(Number(e.target.value))}
          className="h-1 flex-1"
          aria-label="موضع التشغيل"
        />
        <span className="w-9">{fmt(p.duration)}</span>
      </div>
    </div>
  );
}
