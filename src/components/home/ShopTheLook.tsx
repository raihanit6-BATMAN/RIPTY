"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Check, ShoppingBag } from "lucide-react";
import { formatPrice } from "@/src/config/store";
import { PRODUCTS, type Product } from "@/src/data/products";
import { useCart } from "@/src/context/CartContext";

const REVEAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const LOOK_SLUGS = [
  "adidas-handball-spezial-suede",
  "dreevv-480gsm-boxy-hoodie",
  "structured-6-panel-twill-cap",
] as const;

function getLookProducts(): Product[] {
  const picked: Product[] = [];
  for (const slug of LOOK_SLUGS) {
    const found = PRODUCTS.find((item) => item.slug === slug);
    if (found) {
      picked.push(found);
    }
  }
  return picked.length === 3 ? picked : PRODUCTS.slice(0, 3);
}

export function ShopTheLook() {
  const prefersReducedMotion = useReducedMotion();
  const { addToCart } = useCart();
  const lookProducts = getLookProducts();

  const [addedId, setAddedId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleQuickAdd = (product: Product) => {
    const defaultSize =
      product.sizes[Math.min(2, product.sizes.length - 1)] ??
      product.sizes[0] ??
      "One Size";
    const defaultColor = product.colors[0];

    addToCart({
      name: product.name,
      size: defaultSize,
      price: product.price,
      colorName: defaultColor?.name,
      image: defaultColor?.images[0],
    });

    setAddedId(product.id);
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setAddedId(null);
    }, 1400);
  };

  const popReveal = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 28 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.55, delay, ease: REVEAL_EASE },
        };

  return (
    <section
      aria-labelledby="shop-the-look-heading"
      className="w-full overflow-x-clip border-t border-neutral-200 bg-[#FFFFFF] py-16 text-[#0A0A0A] md:py-24"
    >
      <div className="mx-auto w-full max-w-[1680px] px-4 md:px-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left (lg:col-span-6): Editorial Streetwear Lookbook Photo */}
          <motion.div {...popReveal(0)} className="lg:col-span-6">
            <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-2xl bg-[#F4F4F4]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1400&q=85"
                alt="DREEVV editorial full-fit streetwear lookbook"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 to-transparent"
              />
              <span className="absolute bottom-5 left-5 rounded-full border border-white/25 bg-black/55 px-3.5 py-1.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-white uppercase backdrop-blur-md">
                LOOK 01 · FULL ROTATION
              </span>
            </div>
          </motion.div>

          {/* Right (lg:col-span-6): Heading + 3-Column Mini Product Showcase */}
          <motion.div
            {...popReveal(0.1)}
            className="flex flex-col items-start lg:col-span-6"
          >
            <p className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#E11D2E] uppercase">
              COMPLETE THE ROTATION
            </p>
            <h2
              id="shop-the-look-heading"
              className="mt-2 font-display text-3xl leading-[1.02] font-black tracking-[-0.03em] text-[#0A0A0A] md:text-5xl"
            >
              Shop The Look.
            </h2>
            <p className="mt-3 max-w-[46ch] font-sans text-sm leading-relaxed text-neutral-600 sm:text-base">
              Three dialed-in essentials paired for effortless daily proportion—add
              individual pieces straight to your bag.
            </p>

            {/* 3-Column Mini Product Cards */}
            <div className="mt-8 grid w-full grid-cols-3 gap-2.5 sm:gap-4">
              {lookProducts.map((product) => {
                const thumb = product.colors[0]?.images[0] ?? "";
                const isAdded = addedId === product.id;

                return (
                  <div
                    key={product.id}
                    className="flex min-w-0 flex-col justify-between"
                  >
                    <div>
                      <Link
                        href={`/product/${product.slug}`}
                        className="group block aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#F5F5F5]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumb}
                          alt={product.name}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      </Link>

                      <Link
                        href={`/product/${product.slug}`}
                        className="mt-2.5 block"
                      >
                        <h3 className="line-clamp-1 font-sans text-xs font-semibold tracking-tight text-[#0A0A0A] hover:underline sm:text-sm">
                          {product.name}
                        </h3>
                        <p className="mt-0.5 font-sans text-xs font-bold text-[#0A0A0A] tabular-nums sm:text-sm">
                          {formatPrice(product.price)}
                        </p>
                      </Link>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleQuickAdd(product)}
                      className={`mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md px-2 font-sans text-[10px] font-bold tracking-[0.06em] text-white uppercase transition-[background-color,transform] duration-150 active:scale-[0.97] sm:h-10 sm:text-[11px] ${
                        isAdded
                          ? "bg-[#E11D2E]"
                          : "bg-[#0A0A0A] hover:bg-[#E11D2E]"
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />
                          <span>ADDED</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag
                            className="hidden h-3.5 w-3.5 shrink-0 sm:block"
                            strokeWidth={1.8}
                          />
                          <span className="truncate">ADD TO CART</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
