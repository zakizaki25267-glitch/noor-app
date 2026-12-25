import type { NextRequest } from "next/server";


export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const lat = Number(sp.get("lat"));
  const lon = Number(sp.get("lon"));
  const method = Number(sp.get("method") ?? 19);
  const school = Number(sp.get("school") ?? 0) === 1 ? 1 : 0;
  const tz = sp.get("tz") ?? "Africa/Algiers";
  const date = sp.get("date") ?? "";

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !/^\d{2}-\d{2}-\d{4}$/.test(date)) {
    return Response.json({ error: "bad params" }, { status: 400 });
  }

  const url =
    `https://api.aladhan.com/v1/timings/${date}?latitude=${lat}&longitude=${lon}` +
    `&method=${method}&school=${school}&timezonestring=${encodeURIComponent(tz)}`;

  try {
    const r = await fetch(url, { next: { revalidate: 3600 } });
    if (!r.ok) return Response.json({ error: "upstream" }, { status: 502 });
    const j = await r.json();
    const t = j.data.timings as Record<string, string>;
    const h = j.data.date.hijri;
    return Response.json({
      timings: {
        Fajr: t.Fajr,
        Sunrise: t.Sunrise,
        Dhuhr: t.Dhuhr,
        Asr: t.Asr,
        Maghrib: t.Maghrib,
        Isha: t.Isha,
      },
      hijri: {
        day: h.day,
        month: h.month.ar,
        year: h.year,
        weekday: h.weekday.ar,
      },
    });
  } catch {
    return Response.json({ error: "network" }, { status: 502 });
  }
}
