"use client";

import { useState } from "react";
import { WILAYAS } from "@/lib/constants";
import { getPosition } from "@/lib/geo";

type El = { id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };
type Mosque = { id: number; name: string; lat: number; lon: number; km: number };

function distance(a: number, b: number, c: number, d: number) {
  const r = Math.PI / 180;
  const h = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export default function Page() {
  const [list, setList] = useState<Mosque[]>([]);
  const [msg, setMsg] = useState("اضغط «القريبة مني» أو اختر ولاية.");
  const [busy, setBusy] = useState(false);
  const [commune, setCommune] = useState("");

  const search = async (lat: number, lon: number, radius: number) => {
    const q = `[out:json][timeout:25];nwr(around:${radius},${lat},${lon})[amenity=place_of_worship][religion=muslim];out center 300;`;
    const r = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(q)}`, {
      headers: { "User-Agent": "noor-app" },
    });
    if (!r.ok) throw new Error("server");
    const j = (await r.json()) as { elements: El[] };
    const out = j.elements
      .map((e) => {
        const y = e.lat ?? e.center?.lat ?? 0;
        const x = e.lon ?? e.center?.lon ?? 0;
        return { id: e.id, name: e.tags?.["name:ar"] || e.tags?.name || "مسجد (بدون اسم)", lat: y, lon: x, km: distance(lat, lon, y, x) };
      })
      .sort((a, b) => a.km - b.km);
    setList(out);
    setMsg(out.length ? `${out.length} مسجد، المسافة محسوبة من نقطة البحث.` : "لا توجد مساجد مسجّلة في الخريطة هنا.");
  };

  const run = async (job: () => Promise<void>, fail: string) => {
    setBusy(true);
    setList([]);
    setMsg("جاري البحث…");
    try {
      await job();
    } catch {
      setMsg(fail);
    } finally {
      setBusy(false);
    }
  };

  const near = () =>
    run(async () => {
      const { latitude, longitude } = (await getPosition()).coords;
      await search(latitude, longitude, 5000);
    }, "تعذّر البحث. تأكد من تشغيل GPS والإنترنت.");

  const byCommune = () => {
    const name = commune.trim();
    if (!name) return;
    void run(async () => {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=dz&accept-language=ar&q=${encodeURIComponent(name)}`,
        { headers: { "User-Agent": "noor-app" } },
      );
      const [place] = (await r.json()) as { lat: string; lon: string; display_name: string }[];
      if (!place) {
        setMsg("لم أجد هذه البلدية. تأكد من الاسم أو أضف اسم الولاية.");
        return;
      }
      await search(Number(place.lat), Number(place.lon), 8000);
      setMsg((m) => `${place.display_name} — ${m}`);
    }, "تعذّر البحث. تأكد من الإنترنت وأعد المحاولة.");
  };

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-extrabold text-gold-soft">المساجد</h1>
      <button className="btn btn-gold w-full" onClick={near} disabled={busy}>
        القريبة مني
      </button>
      <div className="flex gap-2">
        <input
          className="input"
          placeholder="اكتب اسم البلدية…"
          value={commune}
          onChange={(e) => setCommune(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") byCommune();
          }}
        />
        <button className="btn btn-gold" onClick={byCommune} disabled={busy}>
          بحث
        </button>
      </div>
      <select
        className="input"
        defaultValue=""
        disabled={busy}
        onChange={(e) => {
          const w = WILAYAS.find((x) => x.name === e.target.value);
          if (w) void run(() => search(w.lat, w.lon, 15000), "تعذّر البحث. تأكد من الإنترنت وأعد المحاولة.");
        }}
      >
        <option value="" disabled>
          أو اختر ولاية
        </option>
        {WILAYAS.map((w) => (
          <option key={w.name} value={w.name}>
            {w.name}
          </option>
        ))}
      </select>
      <p className="text-sm text-cream/60">{msg}</p>
      {list.map((m) => (
        <a
          key={m.id}
          className="glass flex items-center justify-between gap-3 p-4"
          href={`https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lon}`}
          target="_blank"
          rel="noreferrer"
        >
          <span className="font-bold">{m.name}</span>
          <span className="text-sm text-gold">{m.km.toFixed(1)} كم</span>
        </a>
      ))}
      <p className="text-xs text-cream/40">البيانات من OpenStreetMap وقد تكون ناقصة.</p>
    </div>
  );
}
