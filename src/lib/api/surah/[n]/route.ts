
type Upstream = {
  data: {
    number: number;
    numberOfAyahs: number;
    revelationType: string;
    ayahs: { numberInSurah: number; text: string; juz: number; page: number }[];
  };
};

export async function GET(_req: Request, ctx: { params: Promise<{ n: string }> }) {
  const { n } = await ctx.params;
  const num = Number(n);
  if (!Number.isInteger(num) || num < 1 || num > 114) {
    return Response.json({ error: "bad surah" }, { status: 400 });
  }
  try {
    const r = await fetch(`https://api.alquran.cloud/v1/surah/${num}/quran-uthmani`, {
      next: { revalidate: 604800 },
    });
    if (!r.ok) return Response.json({ error: "upstream" }, { status: 502 });
    const j = (await r.json()) as Upstream;
    return Response.json({
      number: j.data.number,
      revelationType: j.data.revelationType,
      ayahs: j.data.ayahs.map((a) => ({
        n: a.numberInSurah,
        text: a.text.replace(/^\uFEFF/, ""),
        juz: a.juz,
        page: a.page,
      })),
    });
  } catch {
    return Response.json({ error: "network" }, { status: 502 });
  }
}
