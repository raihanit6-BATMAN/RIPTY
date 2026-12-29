"use client";

import { useEffect, useState, type ReactNode } from "react";
import { hasPreloaderCompleted } from "@/src/components/layout/Preloader";
import { AnnouncementBar } from "@/src/components/layout/AnnouncementBar";
import { Navbar } from "@/src/components/layout/Navbar";
import { HeroSection } from "@/src/components/home/HeroSection";
import type { Product } from "@/src/data/products";
import type { LiveStorefrontSettings } from "@/src/lib/storefront";

interface StorefrontShellProps {
  children?: ReactNode;
  liveSettings?: LiveStorefrontSettings;
  liveProducts?: Product[];
}

export function StorefrontShell({
  children,
  liveSettings,
  liveProducts,
}: StorefrontShellProps) {
  const [isHeroRevealed, setIsHeroRevealed] = useState(() =>
    hasPreloaderCompleted()
  );

  useEffect(() => {
    if (hasPreloaderCompleted()) {
      setIsHeroRevealed(true);
      return;
    }
    const handleReveal = () => setIsHeroRevealed(true);
    window.addEventListener("dreevv:preloader-reveal", handleReveal);
    return () => {
      window.removeEventListener("dreevv:preloader-reveal", handleReveal);
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-asphalt text-chalk">
      <AnnouncementBar />
      <Navbar
        liveProducts={liveProducts}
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
