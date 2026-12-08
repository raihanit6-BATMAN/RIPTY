const SILHOUETTE_BRANDS = [
  "NIKE",
  "ADIDAS",
  "NEW BALANCE",
  "JORDAN",
  "PUMA",
  "ASICS",
  "DREEVV APPAREL",
] as const;

export function BrandMarquee() {
  return (
    <section
      aria-label="Curated silhouettes and brands"
      className="relative w-full border-y border-[#E2E2DE] bg-[#F7F7F5] text-[#111214]"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col md:flex-row md:items-center">
        {/* Left Stationary Label Cell */}
        <div className="shrink-0 border-b border-[#E2E2DE] px-5 py-4 sm:px-8 md:border-r md:border-b-0 md:py-6 lg:px-12">
          <span className="font-mono text-[11px] font-medium tracking-[0.15em] text-[#686A70] uppercase">
            CURATED SILHOUETTES FROM
          </span>
        </div>

        {/* Right Smooth Monochrome Typographic Marquee */}
        <div
          className="relative flex-1 overflow-hidden py-5 md:py-6"
          style={{
            maskImage:
              "linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)",
          }}
        >
          <div className="animate-dreevv-brand-marquee flex items-center">
            {[0, 1].map((trackIdx) => (
              <div
                key={trackIdx}
                aria-hidden={trackIdx === 1 ? "true" : undefined}
                className="flex shrink-0 items-center"
              >
                {SILHOUETTE_BRANDS.map((brand, idx) => (
                  <div
                    key={`${trackIdx}-${brand}-${idx}`}
                    className="flex shrink-0 items-center"
                  >
                    <span className="cursor-default px-7 font-display text-lg leading-none font-black tracking-[-0.03em] text-[#111214]/35 uppercase transition-colors duration-300 hover:text-[#111214] sm:px-9 sm:text-xl">
                      {brand}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-sm text-[#111214]/20 select-none"
                    >
                      ·
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
