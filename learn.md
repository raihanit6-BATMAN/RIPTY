# DREEVV — Project Architecture, Modification Guide & Security Audit (`learn.md`)

এই ডকুমেন্টটি **DREEVV** ই-কমার্স স্টোরফ্রন্ট, অ্যাডমিন প্যানেল, বারকোড সিস্টেম এবং রিটেইল POS-এর সম্পূর্ণ টেকনিক্যাল গাইড। ভবিষ্যতে যেকোনো ডিজাইন, ফিচার বা API পরিবর্তন করার আগে এই গাইডটি দেখে নিলে কোনো কিছু না ভেঙে নিরাপদে কাজ করা যাবে।

---

## ১. কীভাবে বানানো হয়েছে (Architecture & Flow)

### Tech Stack
- **Framework:** Next.js `16.4.6` (App Router, Turbopack, Cache Components, `proxy.ts`)
- **UI & Motion:** React `19.3`, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Database & ORM:** PostgreSQL (Neon) + Prisma ORM `6.19.3` (pinned exact version)
- **Auth & Validation:** `jose` (HS256 signed `HttpOnly` JWT session cookie), Node `crypto.scryptSync` + `timingSafeEqual`, `zod` v4
- **POS & Barcodes:** `jsbarcode` (Code-128 numeric serial stickers), `html5-qrcode` (camera scanner), hardware USB/Bluetooth HID keyboard scanner listener, isolated hidden-`iframe` 80mm thermal receipt & roll sticker printer

### ফোল্ডার স্ট্রাকচার (Folder Structure)
```text
f:\rifty-main\
├── app/                         # Next.js App Router পেজ ও API রুট
│   ├── layout.tsx               # রুট লেআউট, Google Fonts (Unbounded, Big Shoulders, Inter) ও CartProvider
│   ├── page.tsx                 # হোমপেজ (Server Component -> live DB data + static fallback)
│   ├── globals.css              # Tailwind v4 ও কাস্টম থিম/অ্যানিমেশন স্টাইল
│   ├── shop/                    # /shop এবং /shop/[category] ক্যাটালগ পেজ
│   ├── product/[slug]/          # প্রোডাক্ট ডিটেইল পেজ (PDP) ও কাস্টম 404
│   ├── admin/
│   │   ├── login/               # অ্যাডমিন লগইন পেজ
│   │   └── (dashboard)/         # প্রটেক্টেড অ্যাডমিন ড্যাশবোর্ড (Products, POS, Barcodes, Orders, Inventory, Categories, Collections, Online Store, Reports, Settings)
│   └── api/admin/**             # সব প্রটেক্টেড REST API এন্ডপয়েন্ট (২৭টি রুট)
├── src/
│   ├── components/
│   │   ├── layout/              # Navbar, AnnouncementBar, Footer, Preloader, StorefrontFooterGate
│   │   ├── home/                # StorefrontShell, HeroSection, ShopTheFitLookbook ("Try the Look."), NewArrivals, ShopByCategory, BrandLogoMarquee, SplitVideoShowcase, EditorialFeatures, CustomerReviews
│   │   ├── catalog/             # ShopCatalogView, EditorialProductCard, ProductCard, ProductDetail
│   │   ├── admin/               # AdminSidebar, AdminLangProvider (বাংলা/EN), ProductForm, AdminProductsTable, AdminLookbookManager, BarcodeSvg, StickerLabel, ThermalReceiptModal, CameraBarcodeScannerModal, GlobalScannerListener
│   │   └── ui/                  # EditorialHeading (scroll-synced wave heading)
│   ├── config/                  # store.ts (খুলনা শোরুম, ডেলিভারি চার্জ, formatPrice), media.ts, announcement.ts
│   ├── context/                 # CartContext.tsx (স্টোরফ্রন্ট শপিং ব্যাগ ও বান্ডেল ডিসকাউন্ট স্টেট)
│   ├── data/                    # products.ts, sneakers.ts, looksData.ts (ডাটাবেস ফাঁকা বা অফলাইন থাকলে নিরাপদ ফলব্যাক)
│   └── lib/                     # prisma.ts, adminAuth.ts, adminValidators.ts, safeApiError.ts, storefront.ts, catalog.ts, lookbook.ts, serialBarcodes.ts, printReceipt.ts, printStickers.ts, revalidateStorefront.ts, adminI18n.ts
├── prisma/
│   ├── schema.prisma            # সম্পূর্ণ ডাটাবেস স্কিমা (12টি মডেল)
│   └── seed.ts                  # প্রাথমিক অ্যাডমিন ও ডেমো ডেটা সিড স্ক্রিপ্ট
├── public/
│   ├── images/                  # লোগো, প্রিলোডার ফ্রেম, লুকবুক, শোকেস ও প্রোডাক্ট ছবি
│   ├── videos/                  # hero-bg.mp4, showcase.mp4
│   ├── robots.txt               # সার্চ ও AI ক্রলার বাউন্ডারি (/admin ও /api ব্লক)
│   └── .well-known/security.txt # RFC 9116 ভলনারেবিলিটি ডিসক্লোজার পলিসি
├── proxy.ts                     # Next.js 16 Edge Proxy (dotfiles, .git, .env, lockfiles 404 ব্লক)
└── next.config.ts               # OWASP 2025 Security Headers, Image remotePatterns, Turbopack config
```

### ডেটা ও স্টেট ফ্লো (Data & State Flow)
1. **Storefront (পাবলিক ওয়েবসাইট):**
   - `app/page.tsx`, `app/shop/page.tsx`, `app/product/[slug]/page.tsx` সার্ভার কম্পোনেন্ট হিসেবে `src/lib/storefront.ts`, `src/lib/catalog.ts`, `src/lib/lookbook.ts` কল করে সরাসরি **Prisma (Neon PostgreSQL)** থেকে লাইভ প্রোডাক্ট, কালার-ওয়াইজ ছবি (`colorImages`), ভ্যারিয়েন্ট স্টক, সেটিংস ও লুকবুক ডেটা আনে।
   - কোনো কারণে DB টেবিল ফাঁকা থাকলে বা সাময়িক নেটওয়ার্ক সমস্যা হলে স্বয়ংক্রিয়ভাবে `src/data/*` স্ট্যাটিক ফলব্যাক দেখায় (জিরো ডাউনটাইম)।
   - ক্লায়েন্ট-সাইড শপিং ব্যাগ (`CartContext.tsx`) `localStorage`-এর সাথে সিঙ্ক থাকে এবং "Try the Look." বান্ডেল ডিসকাউন্ট সাপোর্ট করে।
2. **Admin Panel & Live Sync:**
   - অ্যাডমিন লগইন (`/api/admin/auth/login`) পাসওয়ার্ড `scryptSync` + `timingSafeEqual` দিয়ে ভেরিফাই করে `dreevv_admin_session` নামে `HttpOnly`, `SameSite=Lax`, `Secure` (production) JWT কুকি সেট করে।
   - অ্যাডমিনে প্রোডাক্ট, ক্যাটাগরি, লুকবুক, স্টক বা অনলাইন স্টোর সেটিংস সেভ হলেই `revalidateStorefront()` কল হয়ে পাবলিক ওয়েবসাইটের ক্যাশ রিয়েল-টাইমে আপডেট করে।
3. **Per-Unit Serial Barcode & POS Flow:**
   - প্রতিটি প্রোডাক্ট ভ্যারিয়েন্টের প্রতিটি ফিজিক্যাল পিসের জন্য `ProductUnit` টেবিলে আলাদা ১০-১২ ডিজিটের Code-128 সিরিয়াল বারকোড তৈরি হয় (`src/lib/serialBarcodes.ts`)।
   - `/admin/barcodes` থেকে `printStickers.ts` ব্যবহার করে `38×25mm` বা `50×30mm` থার্মাল রোলে স্টিকার প্রিন্ট করা হয়।
   - `/admin/pos`-এ USB স্ক্যানার (`GlobalScannerListener.tsx`) বা ক্যামেরা (`CameraBarcodeScannerModal.tsx`) দিয়ে স্ক্যান করলে `/api/admin/pos/scan` পিসটি শনাক্ত করে, `/api/admin/pos/thumb/[variantId]` ফাস্ট থাম্বনেইল দেখায়, এবং চেকআউট (`/api/admin/pos/checkout`) পুরো অর্ডার + স্টক কমানো + `ProductUnit` মার্ক করা একটি অ্যাটমিক `prisma.$transaction()`-এ সম্পন্ন করে এবং `printReceipt.ts` দিয়ে ৮০মিমি রিসিট প্রিন্ট করে।

---

## ২. কীভাবে কী পরিবর্তন করবে (Modification Guide)

| কী পরিবর্তন করতে চাও | কোন ফাইলে হাত দেবে | নোট / সতর্কতা |
|---|---|---|
| **ব্র্যান্ড কালার, ফন্ট বা গ্লোবাল CSS** | `app/layout.tsx`, `app/globals.css` | DREEVV-এর মূল থিম `#E11D2E` (Crimson), `#0A0A0A` (Black), `#FFFFFF` (White)। `EditorialHeading` ও লোগো ফন্ট (`Unbounded`) বদলাবে না। |
| **Navbar লিংক, মেগা-মেনু বা মোবাইল ড্রয়ার** | `src/components/layout/Navbar.tsx`, `src/lib/catalogNavigation.ts` | ডেক্সটপ হোভার ব্রিজ ও মোবাইল ২-লেভেল ড্রয়ার আলাদা করে হ্যান্ডেল করা আছে। |
| **অ্যানাউন্সমেন্ট বার / হিরো / শোকেস ভিডিও ও ছবি** | অ্যাডমিন প্যানেল `/admin/online-store` (কোড: `src/components/home/HeroSection.tsx`, `SplitVideoShowcase.tsx`, `src/config/announcement.ts`) | কোড না ধরেই `/admin/online-store` থেকে লাইভ চেঞ্জ করা যায়। |
| **"Try the Look." লুকবুক সেকশন** | অ্যাডমিন `/admin/online-store` (কোড: `src/components/home/ShopTheFitLookbook.tsx`, `src/lib/lookbook.ts`) | ৮-স্লট ৩৬০° অরবিটাল ড্র্যাগ ফিজিক্স ও রুট `<section>`-এর `isolate z-0` কখনোই মুছবে না (নইলে Navbar/Preloader-এর ওপর ওভারল্যাপ করবে)। |
| **হোমপেজ "Shop By Category" Bento গ্রিড** | `src/components/home/ShopByCategory.tsx`, `src/components/ui/EditorialHeading.tsx` | ছবি `/admin/online-store` থেকে বদলানো যায়। `EditorialHeading`-এ `singleLine` প্রপ শুধু এই সেকশনের জন্য। |
| **ফুটার, শোরুম ঠিকানা, ফোন ও ডেলিভারি জোন** | `src/components/layout/Footer.tsx`, `src/config/store.ts` | ফুটার হেডিংয়ে `completeAtBottom` প্রপ রাখা জরুরি যেন স্ক্রল টেক্সট-ফিল ১০০% শেষ হয়। |
| **/shop ফিল্টার ও প্রোডাক্ট কার্ড** | `src/components/catalog/ShopCatalogView.tsx`, `EditorialProductCard.tsx`, `src/lib/catalog.ts` | কার্ডের ছবির ওপর কোনো hover quick-add বাটন বা size strip যোগ করবে না। |
| **প্রোডাক্ট ডিটেইল পেজ (PDP)** | `app/product/[slug]/page.tsx`, `src/components/catalog/ProductDetail.tsx` | `?color=` URL প্যারাম দিয়ে কালার-অনুযায়ী ছবি ও স্টক সাইজ ফিল্টার হয়। |
| **অ্যাডমিন প্রোডাক্ট ফর্ম ও ফটো আপলোড** | `src/components/admin/ProductForm.tsx`, `app/api/admin/products/**`, `app/api/admin/upload/route.ts` | Vercel serverless-এ ফাইলসিস্টেম read-only, তাই `fs.writeFile` ব্যবহার করবে না (Cloudinary বা data URL fallback ব্যবহার করবে)। |
| **বারকোড স্টিকার ও ৮০মিমি রিসিট ডিজাইন** | `src/lib/printStickers.ts`, `src/components/admin/StickerLabel.tsx`, `src/lib/printReceipt.ts`, `src/components/admin/ThermalReceiptModal.tsx` | HTML টেমপ্লেটে যেকোনো ডায়নামিক টেক্সট অবশ্যই `escapeHtml()` দিয়ে পাস করতে হবে। |
| **অ্যাডমিন ভাষা (বাংলা / English)** | `src/lib/adminI18n.ts`, `src/components/admin/AdminLangProvider.tsx` | নতুন কোনো অ্যাডমিন লেবেল যোগ করলে দুই ভাষাতেই (`en` ও `bn`) কি যোগ করবে। |
| **ডাটাবেস টেবিল / কলাম যোগ করা** | `prisma/schema.prisma` | পরিবর্তনের পর `npx prisma db push` (বা `migrate`) এবং `npx prisma generate` চালাতে হবে। |
| **সিকিউরিটি হেডার ও ব্লকড পাথ** | `next.config.ts`, `proxy.ts` | `Permissions-Policy`-তে `camera=(self)` রাখতে হবে যাতে POS ক্যামেরা স্ক্যানার কাজ করে। |

---

## ৩. কী কী ফিক্স করা হলো (Audit & Fixes Log)

তারিখ: **১২ ডিসেম্বর ২০২৬** — পুরো প্রজেক্টে `coding-standards`, `security-review`, `web-perimeter-owasp-2025-audit`, `verification-loop` এবং `delivery-gate` রান করে নিচের সমস্যাগুলো শনাক্ত ও সমাধান করা হয়েছে:

### ক. সিকিউরিটি ও OWASP Top 10:2025 ফিক্স
1. **[HIGH — A02/A07:2025] Production-এ Hardcoded JWT Secret Fallback বন্ধ করা হয়েছে (`src/lib/adminAuth.ts`):**
   - *সমস্যা:* `ADMIN_SESSION_SECRET` env ভেরিয়েবল না থাকলেও প্রোডাকশনে হার্ডকোডেড ফলব্যাক স্ট্রিং দিয়ে JWT সাইন/ভেরিফাই হচ্ছিল।
   - *সমাধান:* `NODE_ENV === "production"` হলে কমপক্ষে ৩২ অক্ষরের `ADMIN_SESSION_SECRET` বাধ্যতামূলক করা হয়েছে (না থাকলে fail-closed error থ্রো করবে)। লোকাল ডেভেলপমেন্টে আগের মতোই ফলব্যাক কাজ করবে।
2. **[MEDIUM — A05:2025] POS Thumbnail এন্ডপয়েন্টে SVG XSS ও Open Redirect ফিক্স (`app/api/admin/pos/thumb/[variantId]/route.ts`):**
   - *সমস্যা:* `data:image/` রিটার্ন করার সময় যেকোনো `image/*` MIME (যেমন `image/svg+xml`) রিটার্ন হতে পারত, এবং `rawSrc.startsWith("/")` চেক `//evil.com` (protocol-relative URL) ব্লক করছিল না।
   - *সমাধান:* স্ট্রিক্ট রাস্টার MIME allowlist (`jpeg`, `png`, `webp`, `avif`, `gif`) ও `X-Content-Type-Options: nosniff` হেডার যোগ করা হয়েছে, এবং `rawSrc.startsWith("/") && !rawSrc.startsWith("//")` দিয়ে ওপেন রিডাইরেক্ট বন্ধ করা হয়েছে।
3. **[MEDIUM — A09/A10:2025] API Error Message Leakage বন্ধ (`src/lib/safeApiError.ts` + ৩টি API রুট):**
   - *সমস্যা:* `app/api/admin/products/route.ts`, `app/api/admin/pos/checkout/route.ts`, এবং `app/api/admin/orders/[id]/return-exchange/route.ts`-এ `catch` ব্লক থেকে সরাসরি `err.message` ক্লায়েন্টে পাঠানো হচ্ছিল, যা Prisma বা ডাটাবেস ইন্টারনাল তথ্য ফাঁস করতে পারত।
   - *সমাধান:* নতুন `src/lib/safeApiError.ts` (`getSafeErrorMessage`) তৈরি করে Prisma/DB/stack প্যাটার্ন ফিল্টার করা হয়েছে, আর আসল এরর শুধু সার্ভার লগে (`console.error`) রাখা হয়েছে।
4. **[MEDIUM — OWASP 2025 Perimeter] Edge Security Headers, Source Map Hardening ও Next.js 16 `proxy.ts` (`next.config.ts`, `proxy.ts`):**
   - `next.config.ts`-এ `poweredByHeader: false`, `productionBrowserSourceMaps: false`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, এবং `Permissions-Policy: camera=(self), microphone=(), geolocation=()` যোগ করা হয়েছে।
   - Next.js 16-এর অফিশিয়াল `proxy.ts` কনভেনশন ব্যবহার করে `/.git`, `/.env`, `/.npmrc`, `/.yarnrc.yml`, `/package.json`, `/package-lock.json`, `/pnpm-lock.yaml`, `/yarn.lock`, `/docker-compose.yml` পাথগুলোতে সরাসরি অ্যাক্সেস `404` দিয়ে ব্লক করা হয়েছে (`/.well-known/security.txt` অক্ষত রেখে)।
5. **[LOW — OWASP 2025 Governance] `public/robots.txt` ও `public/.well-known/security.txt` যোগ করা হয়েছে:**
   - সার্চ ইঞ্জিন ও AI ক্রলার (`GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `CCBot`)-এর জন্য `/admin/` এবং `/api/` ডিসঅ্যালাউ করা হয়েছে, এবং RFC 9116 অনুযায়ী `security.txt` যুক্ত করা হয়েছে।

### খ. কোড কোয়ালিটি ও ডেড-কোড ক্লিনআপ
6. **ESLint কনফিগ ফিক্স (`eslint.config.mjs`):**
   - `.agents/**` ফোল্ডারটি `globalIgnores`-এ না থাকায় `npm run lint` ফেল করছিল। `.agents/**` যোগ করার পর পুরো প্রজেক্টে **০ এরর ও ০ ওয়ার্নিং** নিয়ে লিন্ট পাস করেছে।
7. **অব্যবহৃত ডেড ফাইল অপসারণ:**
   - পুরো কোডবেস স্ক্যান করে ০ রেফারেন্স থাকা ১২টি পুরোনো লেগ্যাসি কম্পোনেন্ট (`BentoCategories`, `BrandManifesto`, `BrandMarquee`, `CuratedSneakers`, `DualCollectionSplit`, `HomeProductMarquee`, `ShopTheLook`, `ShowroomSection`, `SneakerSpotlight360`, `WhyDreevv`, `WhyDreevvBento`, `CategoryShowcase`) এবং খালি `New Text Document.txt` ফাইল রিমুভ করা হয়েছে।

### গ. Verification Loop রেজাল্ট
- **Type Check (`npx tsc --noEmit`):** PASS (0 errors)
- **Lint (`npm run lint`):** PASS (0 errors, 0 warnings)
- **Production Build (`npm run build`):** PASS (82 routes + `ƒ Proxy (Middleware)`, 0 errors)
- **Auth Guard Audit (27 API routes):** সব ২৫টি প্রটেক্টেড অ্যাডমিন API-তে `getAdminSession()` যাচাইকৃত (শুধু `login` ও `logout` পাবলিক, এবং `login`-এ per-IP rate limiting সক্রিয়)।
- **XSS / Secret Scan (`app/`, `src/`):** `dangerouslySetInnerHTML`, `eval()`, হার্ডকোডেড API key বা `console.log` ০টি।

---

## ৪. ভবিষ্যতের নিয়ম (Do's & Don'ts)

### করণীয় (Do's)
- **Next.js 16 ডকস চেক করো:** নতুন কোনো Next.js API (যেমন `proxy.ts`, `cookies()`, `params`, `next/font`) ব্যবহারের আগে `node_modules/next/dist/docs/` দেখে নাও (`AGENTS.md` নিয়ম)।
- **সব নতুন অ্যাডমিন API সুরক্ষিত রাখো:** প্রতিটি নতুন `/api/admin/**` রুটের শুরুতে `const session = await getAdminSession(); if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });` বসাও, `zod` দিয়ে ইনপুট ভ্যালিডেট করো, এবং `catch` ব্লকে `getSafeErrorMessage()` ব্যবহার করো।
- **স্টক ও অর্ডার পরিবর্তন অ্যাটমিক রাখো:** যেকোনো স্টক কমানো/বাড়ানো বা POS/Return লজিক `prisma.$transaction(..., { maxWait: 10000, timeout: 25000 })`-এর ভেতরে ব্যাচ কুয়েরি (`createMany`) দিয়ে চালাও।
- **প্রোডাকশন এনভায়রনমেন্ট ভেরিয়েবল:** Vercel বা সার্ভার ডিপ্লয় করার সময় অবশ্যই `DATABASE_URL` এবং কমপক্ষে ৩২ অক্ষরের র‍্যান্ডম `ADMIN_SESSION_SECRET` সেট করবে।
- **স্টোরফ্রন্ট সিঙ্ক:** অ্যাডমিনে প্রোডাক্ট/সেটিংস/লুকবুক আপডেট হলে অবশ্যই `revalidateStorefront()` কল করবে।
- **উইন্ডোজে বিল্ড করার আগে:** `npm run dev` চালু থাকলে সেটি বন্ধ করে তবেই `npm run build` চালাবে, নইলে Prisma Windows DLL (`query_engine-windows.dll.node`) `EPERM` লক এরর দিতে পারে।

### বর্জনীয় (Don'ts)
- **Prisma ভার্সন আনপিন করবে না:** `@prisma/client` ও `prisma` উভয়ই exact `6.19.3`-এ পিন করা আছে — মিসম্যাচ হলে Vercel বিল্ড ফেল করবে।
- **সার্ভারলেস ফাইলসিস্টেমে রাইট করবে না:** প্রোডাক্ট বা লুকবুক ছবি সেভ করতে কখনো `fs.writeFile` ব্যবহার করবে না (Vercel-এ কাজ করবে না)।
- **স্টোরফ্রন্টে `costPrice` এক্সপোজ করবে না:** পাবলিক `src/lib/storefront.ts` বা `catalog.ts` কুয়েরিতে কখনো `costPrice` সিলেক্ট করবে না।
- **`useEffect`-এ সিঙ্ক্রোনাস `setState` এড়িয়ে চলো:** React 19 ESLint নিয়ম (`react-hooks/set-state-in-effect`) মেনে চলবে।
- **স্টিকার/রিসিট HTML-এ raw স্ট্রিং বসাবে না:** `printReceipt.ts` বা `printStickers.ts`-এ কোনো নতুন ফিল্ড যোগ করলে অবশ্যই `escapeHtml()` ব্যবহার করবে।
- **কোনো সিক্রেট কমিট করবে না:** `.env` বা `.env.local` কখনো Git-এ ট্র্যাক বা পুশ করবে না।
