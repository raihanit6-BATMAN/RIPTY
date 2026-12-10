import fs from "node:fs";
import path from "node:path";
import { Suspense } from "react";
import { StorefrontShell } from "@/src/components/home/StorefrontShell";
import { ShopTheFitLookbook } from "@/src/components/home/ShopTheFitLookbook";
import { SectionTransition } from "@/src/components/home/MotionPrimitives";
import { NewArrivals } from "@/src/components/home/NewArrivals";
import { ShopByCategory } from "@/src/components/home/ShopByCategory";
import { BrandLogoMarquee } from "@/src/components/home/BrandLogoMarquee";
import { SplitVideoShowcase } from "@/src/components/home/SplitVideoShowcase";
import { EditorialFeatures } from "@/src/components/home/EditorialFeatures";
import { CustomerReviews } from "@/src/components/home/CustomerReviews";
import {
  getLiveCatalogProducts,
  getLiveHomepageCategories,
  getLiveStorefrontSettings,
} from "@/src/lib/storefront";
import { getLiveTryTheLooks } from "@/src/lib/lookbook";

const SUPPORTED_LOGO_EXTENSIONS = new Set([
  ".webp",
  ".png",
  ".svg",
  ".jpg",
  ".jpeg",
  ".avif",
]);

function readLogoDirectory(relativeDir: string): string[] {
  const fullDir = path.join(process.cwd(), "public", relativeDir);
  if (!fs.existsSync(fullDir)) {
    return [];
  }

  try {
    return fs
      .readdirSync(fullDir, { withFileTypes: true })
      .filter((entry) => {
        if (!entry.isFile()) return false;
        const name = entry.name;
        if (name.startsWith(".") || name.toLowerCase() === "readme.txt") {
          return false;
        }
        const ext = path.extname(name).toLowerCase();
        return SUPPORTED_LOGO_EXTENSIONS.has(ext);
      })
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(
        (entry) =>
          `/${relativeDir.replace(/\\/g, "/")}/${encodeURIComponent(entry.name)}`
      );
  } catch {
    return [];
  }
}

function getHomepageLogos(): string[] {
  // Primary folder: public/images/logos/ (also picks up existing public/images/logo/ files automatically)
  const fromLogos = readLogoDirectory("images/logos");
  const fromLogo = readLogoDirectory("images/logo");
  return [...fromLogos, ...fromLogo];
}

async function LiveHomeContent({ logos }: { logos: string[] }) {
  const [liveSettings, liveProducts, liveCategories, liveLooks] =
    await Promise.all([
      getLiveStorefrontSettings(),
      getLiveCatalogProducts(),
      getLiveHomepageCategories(),
      getLiveTryTheLooks(),
    ]);

  return (
    <StorefrontShell liveSettings={liveSettings}>
      <ShopTheFitLookbook liveLooks={liveLooks} />
      <SectionTransition>
        <NewArrivals liveProducts={liveProducts} />
      </SectionTransition>
      <SectionTransition>
        <ShopByCategory liveCategories={liveCategories} />
      </SectionTransition>
      <BrandLogoMarquee logos={logos} />
      <SplitVideoShowcase
        liveShowcase={{
          mediaType: liveSettings.showcaseMediaType,
          videoUrl: liveSettings.showcaseVideoUrl,
          altVideoUrl: liveSettings.showcaseAltVideoUrl,
          imageUrl: liveSettings.showcaseImageUrl,
          leftImage: liveSettings.showcaseLeftImage,
          rightImage: liveSettings.showcaseRightImage,
        }}
      />
      <SectionTransition>
        <EditorialFeatures />
      </SectionTransition>
      <SectionTransition>
        <CustomerReviews />
      </SectionTransition>
    </StorefrontShell>
  );
}

export default function HomePage() {
  const logos = getHomepageLogos();

  return (
    <Suspense
      fallback={
        <StorefrontShell>
          <ShopTheFitLookbook />
          <SectionTransition>
            <NewArrivals />
          </SectionTransition>
          <SectionTransition>
            <ShopByCategory />
          </SectionTransition>
          <BrandLogoMarquee logos={logos} />
          <SplitVideoShowcase />
          <SectionTransition>
            <EditorialFeatures />
          </SectionTransition>
          <SectionTransition>
            <CustomerReviews />
          </SectionTransition>
        </StorefrontShell>
      }
    >
      <LiveHomeContent logos={logos} />
    </Suspense>
  );
}
