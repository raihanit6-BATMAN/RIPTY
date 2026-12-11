"use client";

import { useCallback, useState, type ReactNode } from "react";
import {
  Preloader,
  hasPreloaderCompleted,
} from "@/src/components/layout/Preloader";
import { AnnouncementBar } from "@/src/components/layout/AnnouncementBar";
import { Navbar } from "@/src/components/layout/Navbar";
import { HeroSection } from "@/src/components/home/HeroSection";
import type { LiveStorefrontSettings } from "@/src/lib/storefront";

interface StorefrontShellProps {
  children?: ReactNode;
  liveSettings?: LiveStorefrontSettings;
}

export function StorefrontShell({
  children,
  liveSettings,
}: StorefrontShellProps) {
  const [isHeroRevealed, setIsHeroRevealed] = useState(() =>
    hasPreloaderCompleted()
  );
  const [isPreloaderComplete, setIsPreloaderComplete] = useState(() =>
    hasPreloaderCompleted()
  );

  const handleRevealStart = useCallback(() => {
    setIsHeroRevealed(true);
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    setIsPreloaderComplete(true);
  }, []);

  return (
    <div className="relative min-h-screen bg-asphalt text-chalk">
      {!isPreloaderComplete && (
        <Preloader
          onRevealStart={handleRevealStart}
          onComplete={handlePreloaderComplete}
        />
      )}

      <AnnouncementBar />
      <Navbar
        liveAnnouncement={
          liveSettings
            ? {
                enabled: liveSettings.announcementEnabled,
                items: liveSettings.announcementItems,
                href: liveSettings.announcementLink,
              }
            : undefined
        }
      />

      <main id="main-content">
        <HeroSection
          isRevealed={isHeroRevealed}
          liveHero={
            liveSettings
              ? {
                  heroTag: liveSettings.heroTag,
                  heroMediaType: liveSettings.heroMediaType,
                  heroVideoUrl: liveSettings.heroVideoUrl,
                  heroAltVideoUrl: liveSettings.heroAltVideoUrl,
                  heroImageUrl: liveSettings.heroImageUrl,
                }
              : undefined
          }
        />
        {children}
      </main>
    </div>
  );
}
