"use client";

interface DreevvDominoLogoProps {
  variant?: "light" | "dark";
  className?: string;
}

/**
 * Pixel-measured letter slice bounds from the official 862x95 DREEVV PNG wordmarks
 * (Segments: D 0..121, R 161..282, E1 324..423, E2 466..565, V1 593..715, V2 738..860).
 * Each slice pivots around its natural bottom contact point for realistic domino physics.
 */
const LETTER_SLICES = [
  {
    id: "D",
    clipPath: "inset(-40% 83.64% -40% -5%)",
    origin: "14.04% 96%",
    animClass: "animate-dreevv-domino-0",
  },
  {
    id: "R",
    clipPath: "inset(-40% 64.85% -40% 16.36%)",
    origin: "32.71% 96%",
    animClass: "animate-dreevv-domino-1",
  },
  {
    id: "E1",
    clipPath: "inset(-40% 48.49% -40% 35.15%)",
    origin: "49.07% 96%",
    animClass: "animate-dreevv-domino-2",
  },
  {
    id: "E2",
    clipPath: "inset(-40% 32.83% -40% 51.51%)",
    origin: "65.55% 96%",
    animClass: "animate-dreevv-domino-3",
  },
  {
    id: "V1",
    clipPath: "inset(-40% 15.78% -40% 67.17%)",
    origin: "75.87% 96%",
    animClass: "animate-dreevv-domino-4",
  },
  {
    id: "V2",
    clipPath: "inset(-40% -5% -40% 84.22%)",
    origin: "92.69% 96%",
    animClass: "animate-dreevv-domino-5",
  },
] as const;

/**
 * Official DREEVV wordmark with periodic domino chain-reaction physics:
 * D nudges R -> E -> E -> V1 -> knocks the final V over onto its side,
 * which pauses briefly and then springs back upright into perfect alignment.
 */
export function DreevvDominoLogo({
  variant = "light",
  className = "h-[14px] sm:h-[16px]",
}: DreevvDominoLogoProps) {
  const src =
    variant === "dark"
      ? "/images/dreevv-logo-dark.png"
      : "/images/dreevv-logo.png";

  return (
    <span
      className={`relative inline-block overflow-visible select-none ${className}`}
      style={{ aspectRatio: "862 / 95" }}
    >
      {/* Invisible baseline sizer for exact natural aspect ratio & accessibility */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="DREEVV"
        className="invisible block h-full w-auto object-contain"
      />

      {LETTER_SLICES.map((slice) => (
        <span
          key={slice.id}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 block ${slice.animClass}`}
          style={{
            clipPath: slice.clipPath,
            transformOrigin: slice.origin,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt=""
            className="block h-full w-full object-contain"
          />
        </span>
      ))}
    </span>
  );
}
