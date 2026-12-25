"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Play, RefreshCw, Search } from "lucide-react";
import { toArabicDigits } from "@/lib/time";
import { load, save } from "@/lib/storage";
import { useSettings, type ReciterSel } from "./SettingsProvider";
import { usePlayer } from "./PlayerProvider";

type Moshaf = { id: number; name: string; server: string; surahs: string };
type Reciter = { id: number; name: string; moshaf: Moshaf[] };

function normalize(s: string) {
  return s
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

const riwaya = (m: Moshaf) => m.name.split(" - ")[0].trim();
const count = (m: Moshaf) => (m.surahs === "all" ? 114 : m.surahs.split(",").length);

export function RecitersView() {
  const { settings, update } = useSettings();
  const player = usePlayer();
  const [list, setList] = useState<Reciter[] | null>(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [rw, setRw] = useState("all");
  const [limit, setLimit] = useState(30);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cached = load<Reciter[] | null>("nur.reciters", null);
      if (cached && tick === 0) {
        setList(cached);
        return;
      }
      try {
        setError(false);
        const r = await fetch("/api/reciters");
        const j = (await r.json()) as { reciters: Reciter[] };
        if (!r.ok || !j.reciters.length) throw new Error("empty");
        if (!cancelled) {
          setList(j.reciters);
          save("nur.reciters", j.reciters);
        }
      } catch {
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const riwayat = useMemo(() => {
    const m = new Map<string, number>();
    list?.forEach((r) => r.moshaf.forEach((x) => m.set(riwaya(x), (m.get(riwaya(x)) ?? 0) + 1)));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [list]);

  const filtered = useMemo(() => {
    if (!list) return [];
    const s = normalize(q.trim());
    return list
      .map((r) => ({ ...r, moshaf: r.moshaf.filter((m) => rw === "all" || riwaya(m) === rw) }))
      .filter((r) => r.moshaf.length > 0 && (!s || normalize(r.name).includes(s)));
  }, [list, q, rw]);

  const toSel = (r: Reciter, m: Moshaf): ReciterSel => ({
    reciterId: r.id,
    reciterName: r.name,
    moshafId: m.id,
    moshafName: m.name,
    server: m.server,
    surahs: m.surahs,
  });

  const choose = (r: Reciter, m: Moshaf) => {
    const sel = toSel(r, m);
    update({ reciter: sel });
    if (player.surah !== null) player.play(player.surah, sel);
  };

  const preview = (r: Reciter, m: Moshaf) => {
    const sel = toSel(r, m);
    update({ reciter: sel });
    player.play(player.surah ?? 1, sel);
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="arabic-serif text-3xl font-bold text-gold-soft">القرّاء</h1>
        <p className="text-sm text-cream/60">
          {list ? `${toArabicDigits(list.length)} قارئاً` : "جميع قرّاء القرآن الكريم"} · اختر القارئ والرواية
        </p>
      </header>

      <div className="glass flex items-center gap-3 p-4">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold text-ink">
          <Check size={20} />
        </span>
        <div>
          <p className="text-xs text-cream/60">القارئ المختار</p>
          <p className="text-lg font-extrabold">{settings.reciter.reciterName}</p>
          <p className="text-xs text-gold-soft">{settings.reciter.moshafName}</p>
        </div>
      </div>

      <div className="relative">
        <Search size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-cream/50" />
        <input
          className="input !ps-10"
          placeholder="ابحث عن قارئ…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setLimit(30);
          }}
        />
      </div>

      {riwayat.length > 0 && (
        <div className="scroll-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
          {[["all", list?.length ?? 0] as [string, number], ...riwayat.slice(0, 12)].map(([name]) => (
            <button
              key={name}
              onClick={() => {
                setRw(name);
                setLimit(30);
              }}
              className={`btn shrink-0 !py-1.5 text-sm ${rw === name ? "btn-gold" : ""}`}
            >
              {name === "all" ? "كل الروايات" : name}
            </button>
          ))}
        </div>
      )}

      {!list && !error && (
        <div className="flex items-center justify-center gap-2 py-16 text-cream/60">
          <Loader2 className="animate-spin" /> جاري تحميل القرّاء…
        </div>
      )}
      {error && (
        <div className="py-10 text-center">
          <p className="mb-3 text-red-200">تعذّر تحميل قائمة القرّاء.</p>
          <button className="btn btn-gold" onClick={() => setTick((t) => t + 1)}>
            <RefreshCw size={16} /> إعادة المحاولة
          </button>
        </div>
      )}

      <div className="space-y-3">
        {filtered.slice(0, limit).map((r) => (
          <div key={r.id} className="glass p-4">
            <h3 className="mb-2 text-lg font-extrabold">{r.name}</h3>
            <div className="space-y-2">
              {r.moshaf.map((m) => {
                const selected = settings.reciter.moshafId === m.id && settings.reciter.reciterId === r.id;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 ${selected ? "bg-gold/15" : "bg-black/20"}`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-gold-soft">{m.name}</p>
                      <p className="text-xs text-cream/50">{toArabicDigits(count(m))} سورة</p>
                    </div>
                    <button className="btn !p-2" onClick={() => preview(r, m)} aria-label="استماع">
                      <Play size={16} />
                    </button>
                    <button className={`btn !py-1.5 text-sm ${selected ? "btn-gold" : ""}`} onClick={() => choose(r, m)}>
                      {selected ? (
                        <>
                          <Check size={15} /> مختار
                        </>
                      ) : (
                        "اختيار"
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {list && filtered.length === 0 && <p className="py-8 text-center text-cream/60">لا توجد نتائج.</p>}
        {filtered.length > limit && (
          <button className="btn w-full" onClick={() => setLimit((l) => l + 40)}>
            عرض المزيد ({toArabicDigits(filtered.length - limit)})
          </button>
        )}
      </div>
    </div>
  );
}
