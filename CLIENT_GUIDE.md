# DREEVV — Client Store Management Guide

Welcome to the official management guide for **DREEVV**. This document explains how to easily update your store's offers, hero video, and preloader photos without touching any complex code. As new sections are added to the website, their usage instructions will be updated right here.

---

## 1. Quick Reference Table

| What You Want to Change | File / Folder Path | How to Update |
| :--- | :--- | :--- |
| **Top Offer Bar (Sale / Promo Text)** | `config/announcement.ts` | Edit the text list or toggle On/Off |
| **Hero Background Video** | `public/videos/hero-bg.mp4` | Replace the video using the exact same filename |
| **Hero Video Thumbnail (Fallback)** | `public/videos/hero-poster.jpg` | Replace the image using the exact same filename |
| **Preloader Stacked Photos** | `public/images/preloader/` | Replace `card-1.jpg` through `card-5.jpg` |
| **Media Paths Configuration** | `config/media.ts` | Central file controlling all media file paths |

---

## 2. How to Update Your Website Content

### A. Updating the Top Offer / Announcement Bar
Use this bar for **Black Friday Sales, Eid Offers, New Sneaker Drops, or Free Shipping** notices.

1. Open `config/announcement.ts`.
2. Update the text inside `announcementConfig`:

```ts
export const announcementConfig = {
  enabled: true, // Change to false to hide the offer bar completely
  items: [
    "BLACK FRIDAY SALE",
    "UP TO 30% OFF",
    "NEW SNEAKER DROPS",
    "FREE SHIPPING OVER 3000 BDT",
  ],
  href: "/#shop-all", // Link when a customer clicks the bar
};
```

3. Save the file. The scrolling offer bar updates automatically.

> **Future Upgrade:** Once the Admin Panel is connected, you will be able to edit offers and turn the bar On/Off directly from your dashboard without opening any files.

---

### B. Changing the Hero Background Video
Swap the homepage background video anytime without editing code.

1. Open the folder: `public/videos/`
2. Replace the existing video with your new file and name it exactly **`hero-bg.mp4`**.
3. *(Optional)* Replace **`hero-poster.jpg`** with a cover frame of your video (shown briefly while the video loads on slow connections).

**Recommended Video Specs (Fast Loading):**
* **Format:** `.mp4` (H.264 codec — works smoothly on Desktop, Android, and iPhone)
* **Resolution:** 1080p or 720p (Landscape / Horizontal)
* **Duration:** 10–20 seconds (clean loop)
* **File Size:** 4 MB – 8 MB (compress with HandBrake or FreeConvert before uploading)
* **Audio:** Not needed (auto-muted by the site)

---

### C. Changing the Preloader Photos
The loading screen displays 5 tilted editorial photos behind the **DREEVV** logo.

1. Open the folder: `public/images/preloader/`
2. Replace any of the 5 images using the **exact same filenames**:
   * `card-1.jpg`
   * `card-2.jpg`
   * `card-3.jpg`
   * `card-4.jpg`
   * `card-5.jpg`

**Recommended Image Specs:**
* **Orientation:** Portrait (`3:4` aspect ratio works best)
* **Style:** High-contrast streetwear, sneakers, garments, or caps (displayed edge-to-edge with no borders)
* **File Size:** Under `300 KB` per image for instant loading

---

### D. Current Store Structure
* **Navigation Categories:** `Shop All`, `Sneakers` (Nike, Adidas, New Balance, Classics), `Garments`, `Caps`, `Accessories`
* **Header Actions:** Search, Wishlist, Account, Shopping Cart
* **Hero Section:** `ELEVATE YOUR EVERYDAY STYLE` (`DROP 01` tag) with live split negative-blend styling, 5-star trust proof, and `Explore Products` CTA button

---

## 3. Running Locally (For Preview)

```bash
# Install dependencies (first time only)
npm install

# Start the local preview server
npm run dev
```

Open `http://localhost:3000` in your browser to preview the store.

---

## 4. Build Roadmap & Upcoming Guides

New client instructions will be added below as each phase is completed:

- [x] **Phase 1:** Brand Preloader, Offer Marquee, Transparent Navbar & Video Hero *(Completed)*
- [ ] **Phase 2:** Category Showcase & Sneakers Brand Strip *(Coming next)*
- [ ] **Phase 3:** Product Grid, Quick-Add & Category Filtering *(Upcoming)*
- [ ] **Phase 4:** Product Detail Page (Size Guide & Multi-Angle Gallery) *(Upcoming)*
- [ ] **Phase 5:** Slide-Out Cart Drawer & Checkout Flow *(Upcoming)*
- [ ] **Phase 6:** Admin Panel / CMS Integration *(Manage products, orders, video, and offers from a web dashboard)*