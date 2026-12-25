import type { NextRequest } from "next/server";


type OM = {
  name: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  admin1?: string;
  country?: string;
};

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) return Response.json({ results: [] });
  try {
    const r = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=12&language=ar&format=json`,
      { next: { revalidate: 86400 } },
    );
    if (!r.ok) return Response.json({ results: [] }, { status: 502 });
    const j = (await r.json()) as { results?: OM[] };
    const results = (j.results ?? []).map((x) => ({
      name: x.name,
      admin: x.admin1 ?? "",
      country: x.country ?? "",
      lat: x.latitude,
      lon: x.longitude,
      tz: x.timezone ?? "UTC",
    }));
    return Response.json({ results });
  } catch {
    return Response.json({ results: [] }, { status: 502 });
  }
}
