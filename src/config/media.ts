export interface PreloaderCardMedia {
  id: string;
  category: string;
  alt: string;
  /** Local easy-swap path inside `public/images/preloader/` */
  src: string;
  /** Graceful backup image if a local file is missing or corrupt */
  fallbackSrc: string;
  /** Pronounced editorial print rotation in degrees */
  rotation: number;
  /** Horizontal offset in px */
  offsetX: number;
  /** Vertical offset in px */
  offsetY: number;
  /** Counter threshold (000 -> 100) when this card snaps onto the stack */
  triggerAt: number;
  /** Alternating thick border color ("white" | "crimson") */
  borderTone: "white" | "crimson";
  /** Tonal gradient surface rendered if both local and remote images are unavailable */
  fallbackSurface: string;
}

/**
 * Easy-swap preloader portrait cards (`public/images/preloader/card-1.webp` .. `card-5.webp`).
 * Automatically falls back to the local `.jpg` files until `.webp` assets are dropped in.
 * Triggered cleanly in sync with the 000 -> 100 counter at 20%, 40%, 60%, 80%, and 100%.
 */
export const preloaderCards: readonly PreloaderCardMedia[] = [
  {
    id: "preloader-card-1",
    category: "Sneakers",
    alt: "Sculpted monochrome leather and mesh low-top sneakers",
    src: "/images/preloader/card-1.webp",
    fallbackSrc: "/images/preloader/card-1.jpg",
    rotation: -18,
    offsetX: -14,
    offsetY: 8,
    triggerAt: 8,
    borderTone: "white",
    fallbackSurface:
      "radial-gradient(circle at 30% 25%, #2a2d34 0%, #111215 70%, #070709 100%)",
  },
  {
    id: "preloader-card-2",
    category: "Garments",
    alt: "Heavyweight structured streetwear outerwear silhouette",
    src: "/images/preloader/card-2.webp",
    fallbackSrc: "/images/preloader/card-2.jpg",
    rotation: 13,
    offsetX: 16,
    offsetY: -10,
    triggerAt: 24,
    borderTone: "crimson",
    fallbackSurface:
      "radial-gradient(circle at 70% 20%, #4a1219 0%, #18090b 72%, #080809 100%)",
  },
  {
    id: "preloader-card-3",
    category: "Caps",
    alt: "Structured six-panel twill cap in matte studio lighting",
    src: "/images/preloader/card-3.webp",
    fallbackSrc: "/images/preloader/card-3.jpg",
    rotation: -11,
    offsetX: -10,
    offsetY: -8,
    triggerAt: 42,
    borderTone: "white",
    fallbackSurface:
      "radial-gradient(circle at 40% 35%, #262930 0%, #101114 75%, #060608 100%)",
  },
  {
    id: "preloader-card-4",
    category: "Footwear",
    alt: "Minimalist tonal runner sneaker profile on dark stone",
    src: "/images/preloader/card-4.webp",
    fallbackSrc: "/images/preloader/card4.jpg",
    rotation: 17,
    offsetX: 12,
    offsetY: 12,
    triggerAt: 60,
    borderTone: "crimson",
    fallbackSurface:
      "radial-gradient(circle at 65% 30%, #4d141b 0%, #160a0c 72%, #070708 100%)",
  },
  {
    id: "preloader-card-5",
    category: "Editorial",
    alt: "Contemporary layered streetwear jacket and accessories",
    src: "/images/preloader/card-5.webp",
    fallbackSrc: "/images/preloader/card-5.jpg",
    rotation: -6,
    offsetX: 0,
    offsetY: 0,
    triggerAt: 78,
    borderTone: "white",
    fallbackSurface:
      "radial-gradient(circle at 50% 25%, #2b2d33 0%, #121317 70%, #050507 100%)",
  },
];

/**
 * Centralized media configuration for Dreevv.
 * Drop or swap `/public/videos/hero-bg.mp4` and `/public/images/hero-poster.jpg`
 * anytime without touching component code.
 */
export const MEDIA_CONFIG = {
  hero: {
    videoSrc: "/videos/hero-bg.mp4",
    posterSrc: "/images/hero-poster.jpg",
    editorialBackdropSrc:
      "https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=2000&q=85",
  },
  showroomVideo: "/videos/showroom.mp4",
  showroomPoster: "/videos/showroom-poster.jpg",
  showroomFallbackImage:
    "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=85",
  showcaseVideo: "/videos/showcase.mp4",
  showcasePoster: "/videos/showcase-poster.jpg",
  showcaseFallbackImage:
    "https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&w=2000&q=85",
  showcaseLeftImage: "/images/showcase/left.jpg",
  showcaseRightImage: "/images/showcase/right.jpg",
  splitLeftFit: "/images/split/left-fit.jpg",
  splitRightFit: "/images/split/right-fit.jpg",
  splitLeftFallback:
    "https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=1400&q=85",
  splitRightFallback:
    "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1400&q=85",
  bento: {
    craftSneakerTextureSrc:
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1400&q=85",
  },
  preloaderCards,
} as const;

export const mediaConfig = MEDIA_CONFIG;
