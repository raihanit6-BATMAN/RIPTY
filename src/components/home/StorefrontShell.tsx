"use client";

import { useCallback, useState, type ReactNode } from "react";
import { Preloader } from "@/src/components/layout/Preloader";
import { AnnouncementBar } from "@/src/components/layout/AnnouncementBar";
import { Navbar } from "@/src/components/layout/Navbar";
import { HeroSection } from "@/src/components/home/HeroSection";

interface StorefrontShellProps {
  children?: ReactNode;
}

export function StorefrontShell({ children }: StorefrontShellProps) {
  const [isHeroRevealed, setIsHeroRevealed] = useState(false);
  const [isPreloaderComplete, setIsPreloaderComplete] = useState(false);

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
      <Navbar />

      <main id="main-content">
        <HeroSection isRevealed={isHeroRevealed} />
        {children}
      </main>
    </div>
  );
}
