"use client";

import { useEffect, useMemo, useState } from "react";
import { Crosshair, Loader2, MapPin, Search, X } from "lucide-react";
import { HOLY_CITIES, WILAYAS, type Loc } from "@/lib/constants";
import { safeTz } from "@/lib/time";
import { useSettings } from "./SettingsProvider";

type Remote = { name: string; admin: string; country: string; lat: number; lon: number; tz: string };

export function LocationPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, update } = useSettings();
  const [q, setQ] = useState("");
  const [remote, setRemote] = useState<Remote[]>([]);
  const [searching, setSearching] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!open || q.trim().length < 2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRemote([]);
      return;
    }
    setSearching(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/geo/search?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal });
        const j = (await r.json()) as { results: Remote[] };
        setRemote(j.results ?? []);
      } catch {
        /* aborted / offline */
      } finally {
        setSearching(false);
      }
    }, 450);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, open]);

  const local = useMemo(() => {
    const s = q.trim();
    const list = [...WILAYAS, ...HOLY_CITIES];
    return s ? list.filter((w) => w.name.includes(s)) : list;
  }, [q]);

  if (!open) return null;

  const choose = (loc: Loc) => {
    update({ location: loc });
    onClose();
  };

  const gps = () => {
    if (!("geolocation" in navigator)) {
      setMsg("المتصفح لا يدعم تحديد الموقع");
      return;
    }
    setGpsBusy(true);
    setMsg("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let name = "موقعي الحالي";
        try {
          const r = await fetch(`/api/geo/reverse?lat=${latitude}&lon=${longitude}`);
          const j = (await r.json()) as { name?: string };
          if (j.name) name = j.name;
        } catch {
          /* offline */
        }
        setGpsBusy(false);
        choose({
          name,
          lat: Number(latitude.toFixed(4)),
          lon: Number(longitude.toFixed(4)),
          tz: safeTz(Intl.DateTimeFormat().resolvedOptions().timeZone),
        });
      },
      () => {
        setGpsBusy(false);
        setMsg("تعذّر تحديد الموقع. فعّل خدمة الموقع أو اختر مدينتك يدوياً.");
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="glass-strong flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-3xl p-5 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="اختيار المنطقة"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-gold-soft">اختيار منطقة السكن</h2>
          <button className="btn !p-2" onClick={onClose} aria-label="إغلاق">
            <X size={20} />
          </button>
        </div>

        <button className="btn btn-gold mb-3 w-full" onClick={gps} disabled={gpsBusy}>
          {gpsBusy ? <Loader2 className="animate-spin" size={18} /> : <Crosshair size={18} />}
          تحديد موقعي تلقائياً
        </button>
        {msg && <p className="mb-3 text-sm text-red-300">{msg}</p>}

        <div className="relative mb-3">
          <Search size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-cream/50" />
          <input
            className="input !ps-10"
            placeholder="ابحث عن ولاية أو مدينة في العالم…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="scroll-thin -me-2 flex-1 space-y-1 overflow-y-auto pe-2">
          {local.map((w) => (
            <Row key={w.name} active={w.name === settings.location.name} title={w.name} sub={w.tz === "Africa/Algiers" ? "الجزائر" : "السعودية"} onClick={() => choose(w)} />
          ))}
          {searching && <p className="py-3 text-center text-sm text-cream/60">جاري البحث…</p>}
          {remote.length > 0 && <p className="px-2 pt-3 text-xs font-bold text-gold">نتائج البحث العالمية</p>}
          {remote.map((r, i) => (
            <Row
              key={`${r.lat}-${r.lon}-${i}`}
              active={false}
              title={r.name}
              sub={[r.admin, r.country].filter(Boolean).join("، ")}
              onClick={() => choose({ name: r.name, lat: r.lat, lon: r.lon, tz: safeTz(r.tz) })}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function Row({ title, sub, active, onClick }: { title: string; sub: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition ${
        active ? "bg-gold/20 text-gold-soft" : "hover:bg-white/10"
      }`}
    >
      <MapPin size={18} className="shrink-0 text-gold" />
      <span className="flex-1 font-bold">{title}</span>
      <span className="text-xs text-cream/50">{sub}</span>
    </button>
  );
}
