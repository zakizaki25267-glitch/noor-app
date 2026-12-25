"use client";

import Link from "next/link";
import { BellRing, Moon, Sparkles, Volume2, X } from "lucide-react";
import { usePrayer } from "./PrayerProvider";

export function AlertBanner() {
  const { alert, dismissAlert, adhanPlaying, stopAdhan, playAdhanNow } = usePrayer();
  if (!alert) return null;
  const Icon = alert.kind === "adhan" ? Moon : alert.kind === "azkar" ? Sparkles : BellRing;
  return (
    <div className="fixed inset-x-3 top-3 z-50 mx-auto max-w-xl lg:ms-auto lg:me-auto" role="alert">
      <div className="slide-down glass-strong pulse-ring flex items-start gap-3 rounded-2xl p-4 shadow-2xl">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold text-ink">
          <Icon size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-lg font-extrabold text-gold-soft">{alert.title}</div>
          <p className="text-sm leading-6 text-cream/85">{alert.body}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {alert.blocked && (
              <button className="btn btn-gold !py-1.5 text-sm" onClick={playAdhanNow}>
                <Volume2 size={16} /> تشغيل الأذان
              </button>
            )}
            {adhanPlaying && (
              <button className="btn !py-1.5 text-sm" onClick={stopAdhan}>
                إيقاف الأذان
              </button>
            )}
            {alert.href && (
              <Link href={alert.href} onClick={dismissAlert} className="btn btn-gold !py-1.5 text-sm">
                ابدأ الآن
              </Link>
            )}
          </div>
        </div>
        <button
          className="rounded-lg p-1 text-cream/60 hover:bg-white/10"
          onClick={() => {
            stopAdhan();
            dismissAlert();
          }}
          aria-label="إغلاق"
        >
          <X size={20} />
        </button>
      </div>
    </div>
  );
}
