"use client";

import type { ReactNode } from "react";
import { SettingsProvider } from "./SettingsProvider";
import { PrayerProvider } from "./PrayerProvider";
import { PlayerProvider } from "./PlayerProvider";
import { AppShell } from "./AppShell";
import { MiniPlayer } from "./MiniPlayer";
import { AlertBanner } from "./AlertBanner";
import { SwRegister } from "./SwRegister";
import { Intro } from "./Intro";
import { TvNav } from "./TvNav";
import "@/lib/local-api";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SettingsProvider>
      <PrayerProvider>
        <PlayerProvider>
          <AppShell>{children}</AppShell>
          <MiniPlayer />
          <AlertBanner />
          <SwRegister />
          <Intro />
          <TvNav />
        </PlayerProvider>
      </PrayerProvider>
    </SettingsProvider>
  );
}
