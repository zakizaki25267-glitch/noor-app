import type { NextRequest } from "next/server";


export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lon = Number(req.nextUrl.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return Response.json({ name: "" }, { status: 400 });
  }
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=14&accept-language=ar`,
      { headers: { "User-Agent": "noor-app" } },
    );
    if (!r.ok) return Response.json({ name: "" });
    const a = ((await r.json()).address ?? {}) as Record<string, string>;
    const commune = a.municipality || a.city || a.town || a.village || a.county || a.suburb;
    return Response.json({ name: [commune, a.state].filter(Boolean).join("، ") });
  } catch {
    return Response.json({ name: "" });
  }
}
