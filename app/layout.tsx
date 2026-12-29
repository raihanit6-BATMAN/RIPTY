import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import {
  Big_Shoulders,
  Big_Shoulders_Inline,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Unbounded,
} from "next/font/google";
import { CartProvider } from "@/src/context/CartContext";
import { StorefrontFooterGate } from "@/src/components/layout/StorefrontFooterGate";
import { LazysizesInit } from "@/src/components/ui/LazysizesInit";
import "./globals.css";

const bigShoulders = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  display: "swap",
});

const bigShouldersInline = Big_Shoulders_Inline({
  variable: "--font-big-shoulders-inline",
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
});

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin"],
  weight: ["800"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#c8102e" },
  ],
};

export const metadata: Metadata = {
  title: "DREEVV — Contemporary Streetwear, Sneakers & Headwear",
  description:
    "Curated sneakers, heavyweight garments, structured caps, and everyday hardware engineered for modern rotation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bigShoulders.variable} ${bigShouldersInline.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} ${unbounded.variable} h-full antialiased`}
    >
      <body className="flex min-h-[100dvh] flex-col bg-[#F4F4F5] text-[#0A0A0A]">
        <LazysizesInit />
        <CartProvider>
          <div className="flex-1">{children}</div>
          <Suspense fallback={null}>
            <StorefrontFooterGate />
          </Suspense>
        </CartProvider>
      </body>
    </html>
  );
}
