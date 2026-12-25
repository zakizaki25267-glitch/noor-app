"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Home, Mic2, Settings, Sparkles, CircleDot, Library, MapPin, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

const ITEMS: { href: string; label: string; icon: LucideIcon; mobile: boolean }[] = [
  { href: "/", label: "الرئيسية", icon: Home, mobile: true },
  { href: "/quran", label: "القرآن", icon: BookOpen, mobile: true },
  { href: "/reciters", label: "القرّاء", icon: Mic2, mobile: true },
  { href: "/mosques", label: "المساجد", icon: MapPin, mobile: true },
  { href: "/library", label: "المكتبة", icon: Library, mobile: true },
  { href: "/azkar", label: "الأذكار", icon: Sparkles, mobile: true },
  { href: "/tasbih", label: "السبحة", icon: CircleDot, mobile: false },
  { href: "/settings", label: "الإعدادات", icon: Settings, mobile: true },
];

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <div className="min-h-dvh">
      {/* Sidebar — desktop / TV */}
      <aside className="glass-strong fixed inset-y-0 start-0 z-30 hidden w-64 flex-col gap-2 rounded-none border-y-0 border-s-0 p-5 lg:flex">
        <Link href="/" className="mb-6 flex items-center gap-3 px-2 py-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-gold-soft to-gold text-2xl text-ink shadow-lg">
            ☪
          </span>
          <span>
            <span className="arabic-serif block text-2xl font-bold text-gold-soft">نُور</span>
            <span className="block text-xs text-cream/60">القرآن · الأذان · الأذكار</span>
          </span>
        </Link>
        {ITEMS.map((it) => {
          const active = isActive(path, it.href);
          const Icon = it.icon;
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3.5 text-lg font-bold transition ${
                active ? "bg-gold text-ink shadow-lg" : "text-cream/80 hover:bg-white/10"
              }`}
            >
              <Icon size={22} />
              {it.label}
            </Link>
          );
        })}
        <p className="mt-auto px-2 text-xs leading-6 text-cream/40">
          «مَن دلّ على خيرٍ فله مثلُ أجرِ فاعله»
        </p>
      </aside>

      <main className="mx-auto w-full max-w-5xl px-4 pb-44 pt-5 sm:px-6 lg:ps-72 lg:pe-8 lg:pb-32">
        {children}
      </main>

      {/* Bottom nav — phones */}
      <nav className="glass-strong fixed inset-x-0 bottom-0 z-30 flex justify-around rounded-none border-x-0 border-b-0 px-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden">
        {ITEMS.filter((i) => i.mobile).map((it) => {
          const active = isActive(path, it.href);
          const Icon = it.icon;
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-bold transition ${
                active ? "text-gold" : "text-cream/60"
              }`}
            >
              <span className={`rounded-full px-2 py-1 transition ${active ? "bg-gold/15" : ""}`}>
                <Icon size={21} />
              </span>
              {it.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
