import type { NextRequest } from "next/server";


export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lon = Number(req.nextUrl.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return Response.json({ name: "" }, { status: 400 });
  }
  try {
    const r = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ar`,
      { next: { revalidate: 86400 } },
    );
    if (!r.ok) return Response.json({ name: "" });
    const j = await r.json();
    const name = [j.city || j.locality, j.principalSubdivision].filter(Boolean).join("، ");
    return Response.json({ name });
  } catch {
    return Response.json({ name: "" });
  }
}
