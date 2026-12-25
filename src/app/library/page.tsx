"use client";

import { useEffect, useState } from "react";

type Tab = "hisn" | "nawawi" | "bukhari";
type Hisn = Record<string, { text?: string[]; footnote?: string[] }>;
type Book = { hadiths: { hadithnumber: number; text: string }[] };

const CDN = "https://cdn.jsdelivr.net/gh/";
const HADITH = `${CDN}fawazahmed0/hadith-api@1/editions/`;

async function load<T>(urls: string[]): Promise<T> {
  for (const u of urls) {
    try {
      const r = await fetch(u);
      if (r.ok) return (await r.json()) as T;
    } catch {
      /* try the next source */
    }
  }
  throw new Error("offline");
}

export default function Page() {
  const [tab, setTab] = useState<Tab>("hisn");
  const [hisn, setHisn] = useState<Hisn | null>(null);
  const [book, setBook] = useState<Book | null>(null);
  const [section, setSection] = useState(1);
  const [open, setOpen] = useState("");
  const [q, setQ] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let off = false;
    const done = <T,>(set: (v: T) => void) => (v: T) => {
      if (!off) set(v);
    };
    const fail = () => {
      if (!off) setError(true);
    };
    setError(false);
    setBook(null);
    if (tab === "hisn") {
      load<Hisn>(["/data/hisn.json", `${CDN}rn0x/hisn_almuslim_json@main/hisn_almuslim.json`]).then(done(setHisn), fail);
    } else {
      const urls =
        tab === "nawawi"
          ? ["/data/nawawi.json", `${HADITH}ara-nawawi.min.json`]
          : [`${HADITH}ara-bukhari/sections/${section}.min.json`, `${HADITH}ara-bukhari/sections/${section}.json`];
      load<Book>(urls).then(done(setBook), fail);
    }
    return () => {
      off = true;
    };
  }, [tab, section]);

  const tabs: [Tab, string][] = [
    ["hisn", "حصن المسلم"],
    ["nawawi", "الأربعون النووية"],
    ["bukhari", "صحيح البخاري"],
  ];
  const chapters = Object.entries(hisn ?? {}).filter(([name]) => name.includes(q.trim()));

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-extrabold text-gold-soft">المكتبة</h1>
      <div className="flex gap-2">
        {tabs.map(([id, label]) => (
          <button key={id} className={`btn flex-1 !px-2 text-sm ${tab === id ? "btn-gold" : ""}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {error && <p className="text-red-300">تعذّر التحميل. تأكد من الإنترنت.</p>}

      {tab === "hisn" && (
        <>
          <input className="input" placeholder="ابحث في أبواب حصن المسلم…" value={q} onChange={(e) => setQ(e.target.value)} />
          {chapters.map(([name, c]) => (
            <div key={name} className="glass p-4">
              <button className="w-full text-start font-bold text-gold-soft" onClick={() => setOpen(open === name ? "" : name)}>
                {name}
              </button>
              {open === name && (
                <>
                  {c.text?.map((t, i) => (
                    <p key={i} className="arabic-serif mt-3 text-xl leading-loose">
                      {t}
                    </p>
                  ))}
                  {c.footnote?.map((t, i) => (
                    <p key={i} className="mt-2 text-xs text-cream/50">
                      {t}
                    </p>
                  ))}
                </>
              )}
            </div>
          ))}
        </>
      )}

      {tab === "bukhari" && (
        <select className="input" value={section} onChange={(e) => setSection(Number(e.target.value))}>
          {Array.from({ length: 97 }, (_, i) => (
            <option key={i} value={i + 1}>
              الكتاب رقم {i + 1}
            </option>
          ))}
        </select>
      )}
      {tab !== "hisn" &&
        book?.hadiths
          .filter((h) => h.text)
          .map((h) => (
            <div key={h.hadithnumber} className="glass p-4">
              <p className="text-sm text-gold">حديث {h.hadithnumber}</p>
              <p className="arabic-serif mt-2 text-xl leading-loose">{h.text}</p>
            </div>
          ))}
    </div>
  );
}
