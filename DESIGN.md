# DREEVV — Admin & POS Design System

## 1. Strict Storefront Isolation Rule
- **NEVER alter public storefront UI** (`app/page.tsx`, `app/shop/**`, `app/product/**`, `src/components/layout/Navbar.tsx`, `Footer.tsx`, `AnnouncementBar.tsx`, `src/components/home/**`, or `app/globals.css`) when working on Admin or POS tasks.
- Public storefront routes only consume live database data via `src/lib/storefront.ts` with static fallbacks and cache revalidation (`revalidateStorefront()`).

---

## 2. DREEVV Red Color Tokens (No Lime Green / No Neon Gradients)
| Role | Token / Hex | Usage |
| :--- | :--- | :--- |
| **Primary Accent (DREEVV Crimson)** | `#E11D2E` | Active icon-rail squircle, primary CTAs (`Save Product`, `Complete Sale`, `Print Stickers`), active POS count pills, low-stock alerts |
| **Primary Hover** | `#C81626` | Hover state for primary crimson buttons |
| **Soft Red Tint** | `#FFF1F2` | Eyebrow pill badges, delete button backgrounds, inline error banners, recommended preset highlights |
| **Obsidian Frame / Rail** | `#111111` | Outer desktop frame, `72px` left icon rail, secondary high-contrast pills, dark stock badges |
| **Card Surface** | `#FFFFFF` | Inner workspace frame (`rounded-[24px]`), all cards, POS product cards, cart line sub-cards |
| **Soft Canvas / Input Surface** | `#F6F7F9` | Admin workspace backdrop, POS `Detail Transaction` container, pill inputs & photo frames |
| **Hairline Border** | `#ECEEF2` | All `1px` card borders, table dividers, and pill outlines |
| **Primary Text** | `#111111` | Headings, product titles, tabular BDT (`৳`) prices |
| **Muted Text** | `#6B7280` | Subtitles, column headers, helper hints, inactive rail icons (`#9CA3AF` on dark) |
| **Brand Wordmark** | `DREE` (`#E11D2E`) + `VV` (`#FFFFFF` on dark / `#111111` on light) | Never use placeholder or third-party brand names |

---

## 3. Admin & POS Layout Rules
1. **Obsidian Icon Rail Shell (`AdminSidebar.tsx`):**
   - Desktop (`md+`): `#111111` outer shell + `72px` collapsed icon rail (with hover tooltips + expand toggle to `224px`) framing a crisp `#FFFFFF` `rounded-[24px]` workspace.
   - Unified `64px` top header bar: dynamic page title on left; quick actions (`Scanner Ready` / `New Product`, `POS`, `Guide`, `Settings`, and Owner profile pill) on right.
   - Mobile (`< md`): compact `#111111` top bar with DREEVV wordmark + slide-over dark navigation drawer.
   - All admin chrome carries `print:hidden` so thermal receipts (`80mm`) and barcode sticker sheets print cleanly.
2. **Viewport-Locked POS Counter (`/admin/pos`):**
   - Desktop (`lg+`) locks to `h-[calc(100vh-116px)]`:
     - **Left (~63%):** Pill search + `Camera` + mute + pill category tabs with `#E11D2E` count pills + non-blocking `rounded-3xl` slide-in anti-fraud photo popup + scrollable 3-column `rounded-2xl` product grid.
     - **Right (~37% — `Detail Transaction`):** Full-height `#F6F7F9` `rounded-3xl` flex column with `flex-1 min-h-0 overflow-y-auto` cart list and `mt-auto shrink-0` pinned bottom checkout stack (zero wasted bottom gap).
3. **Add / Edit Product Editor (`ProductForm.tsx`):**
   - Balanced 2-column grid (`lg:grid-cols-12`, 8 cols main / 4 cols `lg:sticky lg:top-6 self-start` sidebar).
   - No hidden/collapsed essential fields; all pricing (`Main Price`, `Offer / Sale Price`, `Buying Cost`) sits side-by-side with live profit feedback underneath.
   - Large readable `h-10` size/color/stock inputs with smart category-based size presets.
4. **Plain Everyday Language:**
   - Prefer shop-friendly labels (`Live` / `Hidden`, `+ Add Sizes`, `Special Price (Opt)`, `Create Missing Barcodes`, `Not Printed Yet`) over technical developer jargon across all admin pages.
