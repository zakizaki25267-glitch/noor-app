import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "نُور – القرآن والأذان والأذكار",
    short_name: "نُور",
    description: "القرآن الكريم بأصوات القرّاء، مواقيت الأذان مع التذكير قبل الأذان، وأذكار الصباح والمساء.",
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#04160f",
    theme_color: "#04160f",
    categories: ["lifestyle", "education"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "أذكار الصباح", url: "/azkar/morning" },
      { name: "أذكار المساء", url: "/azkar/evening" },
      { name: "القرآن الكريم", url: "/quran" },
    ],
  };
}
