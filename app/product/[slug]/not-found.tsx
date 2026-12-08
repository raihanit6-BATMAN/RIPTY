import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/src/components/layout/Navbar";

export default function ProductNotFound() {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0A0A0A]">
      <Navbar />
      <main className="mx-auto flex min-h-[75vh] w-full max-w-xl flex-col items-center justify-center px-6 pt-24 text-center">
        <p className="font-mono text-xs font-bold tracking-[0.2em] text-[#E11D2E] uppercase">
          404 · ARCHIVE MISS
        </p>
        <h1 className="mt-3 font-display text-5xl leading-none font-black tracking-[-0.015em] uppercase sm:text-6xl">
          PIECE NOT FOUND
        </h1>
        <p className="mt-3 font-sans text-sm leading-relaxed text-neutral-500">
          This piece may have sold out or moved from the DREEVV studio vault.
        </p>
        <Link
          href="/shop"
          className="mt-7 inline-flex items-center gap-2 bg-[#0A0A0A] px-6 py-3.5 font-mono text-xs font-bold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#E11D2E] active:scale-[0.98]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Back to Shop</span>
        </Link>
      </main>
    </div>
  );
}
