
type Upstream = {
  reciters: {
    id: number;
    name: string;
    moshaf: {
      id: number;
      name: string;
      server: string;
      surah_total: number;
      surah_list: string;
    }[];
  }[];
};

export async function GET() {
  try {
    const r = await fetch("https://www.mp3quran.net/api/v3/reciters?language=ar", {
      next: { revalidate: 86400 },
    });
    if (!r.ok) return Response.json({ reciters: [] }, { status: 502 });
    const j = (await r.json()) as Upstream;
    const reciters = j.reciters
      .map((x) => ({
        id: x.id,
        name: x.name,
        moshaf: x.moshaf.map((m) => ({
          id: m.id,
          name: m.name,
          server: m.server.endsWith("/") ? m.server : m.server + "/",
          surahs: m.surah_total >= 114 ? "all" : m.surah_list,
        })),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "ar"));
    return Response.json({ reciters });
  } catch {
    return Response.json({ reciters: [] }, { status: 502 });
  }
}
