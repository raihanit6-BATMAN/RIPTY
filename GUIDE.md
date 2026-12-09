# DREEVV — Developer & Operations Guide

## 1. Tech Stack
- **Framework:** Next.js 16 (App Router, React 19, Turbopack, `cacheComponents: true`)
- **Language:** TypeScript (strict) + Tailwind CSS v4
- **Database:** PostgreSQL (Neon Serverless or self-hosted PostgreSQL) via **Prisma ORM `6.19.3`**
- **Auth & Security:** Salted `crypto.scryptSync` + `timingSafeEqual` passwords, HS256 JWT (`jose`) in `HttpOnly`, `SameSite=Lax`, `secure` (prod) cookies, Zod input validation, per-IP login brute-force rate limiting
- **Barcodes & Scanning:** `jsbarcode` (high-contrast Code-128C SVG labels), hands-free USB/Bluetooth HID keyboard-wedge listener (`GlobalScannerListener.tsx`), optional camera scanner (`html5-qrcode`)
- **Media:** Optional Cloudinary unsigned direct upload with automatic client-side Canvas WebP/JPEG compression fallback (Vercel read-only filesystem safe)

---

## 2. Folder Structure
```text
f:\rifty-main\
├── prisma/
│   ├── schema.prisma              # Normalized e-commerce + serialized POS schema
│   └── seed.ts                    # Initial Owner user, categories, collections & products
├── app/                           # Next.js App Router pages & API routes
│   ├── page.tsx                   # Public Storefront Homepage (DO NOT alter during admin work)
│   ├── shop/                      # Public Catalog (/shop, /shop/[category])
│   ├── product/[slug]/            # Public Product Detail Page
│   ├── admin/
│   │   ├── login/                 # Protected admin login screen
│   │   └── (dashboard)/           # Authenticated Admin & POS routes
│   │       ├── layout.tsx         # Server auth gate + onboarding check + obsidian shell
│   │       ├── page.tsx           # Store Summary / Overview
│   │       ├── pos/               # Viewport-locked 2-column Retail POS Counter
│   │       ├── orders/            # Orders, Receipt Reprints, Returns & Size Exchanges
│   │       ├── products/          # Product list, Add Product (/new), Edit Product (/[id])
│   │       ├── barcodes/          # Per-unit unique Code-128C Sticker Printer
│   │       ├── inventory/         # Stock Manager & Inventory Audit Log
│   │       ├── categories/        # Category / sub-category management
│   │       ├── collections/       # Seasonal Drop management
│   │       ├── online-store/      # Live Announcement Bar, Hero & Lookbook Hotspot editor
│   │       ├── reports/           # Net Profit, Payment Mix, China Batch/Lot & CSV export
│   │       └── settings/          # Delivery fees, bKash/Nagad merchant numbers, receipt footer
│   └── api/admin/                 # All protected admin REST endpoints (enforce getAdminSession)
└── src/
    ├── components/admin/          # AdminShell, ProductForm, AdminProductsTable, POS Guide, Barcodes
    ├── components/home|layout/    # Public Storefront UI (isolated from admin)
    └── lib/
        ├── prisma.ts              # Prisma singleton client
        ├── adminAuth.ts           # Password hashing + JWT session cookie helpers
        ├── adminValidators.ts     # Shared Zod schemas
        ├── serialBarcodes.ts      # In-memory prefix allocator & batch ProductUnit helpers
        ├── storefront.ts          # Live DB queries for storefront with static fallback
        └── revalidateStorefront.ts# Instant Next.js cache revalidation on admin mutations
```

---

## 3. Unique Per-Unit Serialized Barcode Flow (`ProductUnit`)
Every single physical piece in stock has its own globally unique numeric Code-128C barcode (`${barcodePrefix}${serialNumber}` — e.g. `260142001`, `260142002`, `260142003`):

1. **Prefix Allocation:** Each `ProductVariant` receives a unique 6–7 digit numeric `barcodePrefix` and a strictly monotonically increasing `nextSerial` counter (never decremented or reset).
2. **Product Creation / Restock:**
   - Creating a product with `stock = N` allocates all variant prefixes in memory and batch-inserts `N` `ProductUnit` rows (`status: "AVAILABLE"`) via a single `createMany` call inside an interactive transaction (`{ maxWait: 10000, timeout: 25000 }`).
   - Restocking `+K` pieces via `/admin/inventory` or editing variant stock upward mints `K` brand-new serials starting from `variant.nextSerial`.
   - Reducing stock `-K` marks the `K` newest `AVAILABLE` units as `REMOVED` without deleting sold audit history.
3. **Old Stock Backfill:** `POST /api/admin/barcodes/backfill-units` runs in fast chunks (`createMany` batches of 250) to serialize any existing in-stock pieces without hitting serverless timeouts.
4. **Sticker Printing (`/admin/barcodes`):**
   - Loads `AVAILABLE` `ProductUnit` rows via `GET /api/admin/barcodes/units`.
   - Defaults to **Not Printed Yet** (`printedAt === null`) and automatically calls `POST /api/admin/barcodes/mark-printed` on print so duplicate tags are never printed accidentally.
   - Supports `38mm × 25mm`, `50mm × 30mm` thermal rolls and `A4` multi-label sheets.

---

## 4. POS Scanner, Checkout & Returns Flow
1. **Hands-Free Hardware Scanning:** `GlobalScannerListener.tsx` listens globally for rapid USB/Bluetooth HID keyboard-wedge bursts (`< 55ms` per char + `Enter`) without needing to focus any input.
2. **Scan Validation (`GET /api/admin/pos/scan?code=...`):**
   - Checks `ProductUnit.barcode` first:
     - `SOLD` → returns HTTP `409` (`Already Sold — Invoice #<invoiceNo>`).
     - `REMOVED` → returns HTTP `409` (`This barcode unit is inactive/removed`).
     - `AVAILABLE` → returns `scannedUnit`, `variant`, `siblings`, and `related` upsell items, opening the non-blocking anti-fraud visual photo popup.
   - **Duplicate Cart Guard:** Re-scanning the same physical serial already in the active bill plays an error tone and refuses to double-count it.
3. **Atomic Checkout (`POST /api/admin/pos/checkout`):**
   - Executes inside `prisma.$transaction()`: recalculates all prices/discounts/VAT strictly server-side, atomically claims exact scanned `unitIds` + oldest `AVAILABLE` units for manual card clicks (`status: "AVAILABLE"` guard), records `OrderItem.unitBarcodes`, decrements `ProductVariant.stock` (`stock >= qty` guard), writes `InventoryLog`, and triggers `revalidateStorefront()`.
4. **Serial-Aware Returns & Exchanges (`/admin/orders`):**
   - Searching `/admin/orders` by scanning either an invoice barcode OR a returned piece's unique serial barcode finds the exact order.
   - Returning a unit flips `ProductUnit.status` back to `AVAILABLE` and increments stock atomically; exchanging claims replacement units as `SOLD`.

---

## 5. Environment Variables (`.env`)
```env
# PostgreSQL connection string (Neon pooled or self-hosted Postgres)
DATABASE_URL="postgresql://user:password@host:5432/dbname?sslmode=require"

# 32+ random character secret for signing HttpOnly admin JWT cookies
ADMIN_SESSION_SECRET="replace-with-32-plus-char-random-secret"

# Initial seed owner credentials (used by `npx tsx prisma/seed.ts`)
ADMIN_EMAIL="owner@dreevv.com"
ADMIN_PASSWORD="change-me-strong-password"

# Optional Cloudinary unsigned CDN uploads (falls back to client-side WebP compression if omitted)
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=""
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=""
```

---

## 6. Deployment Steps

### Local Development
```bash
npm install
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

### Vercel Deployment
1. Connect the GitHub repository in Vercel.
2. Add `DATABASE_URL` and `ADMIN_SESSION_SECRET` (and optional `NEXT_PUBLIC_CLOUDINARY_*`) under **Project Settings → Environment Variables**.
3. `package.json` pins `@prisma/client` and `prisma` to `6.19.3` with `"postinstall": "prisma generate"` and `"build": "prisma generate && next build"`.
4. After deploying schema changes, run `npx prisma db push` once against your production `DATABASE_URL`.

### Linux VPS (Node.js + PM2 / Nginx)
```bash
git pull origin main
npm ci
npx prisma db push
npm run build
pm2 start npm --name "dreevv" -- start
```
Proxy port `3000` behind Nginx with HTTPS (Let's Encrypt) so camera scanning and secure cookies work cleanly.
