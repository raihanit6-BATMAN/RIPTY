/**
 * Centralized Top Announcement / Offer Bar Configuration.
 *
 * Edit promotional offers here anytime (e.g., Black Friday Sale, Eid Offer, Free Shipping).
 * Set `enabled: false` to hide the top bar completely and automatically shift the Navbar to `top-0`.
 *
 * ADMIN / API READY:
 * This typed structure is designed so it can later be replaced directly with a database query
 * or Admin Panel CMS endpoint (e.g., `GET /api/storefront/announcement`) without changing UI components.
 */
export interface AnnouncementConfig {
  enabled: boolean;
  items: string[];
  href?: string;
}

export const announcementConfig: AnnouncementConfig = {
  enabled: true,
  items: [
    "NEW SNEAKER DROPS",
    "UP TO 30% OFF",
    "GARMENTS & CAPS",
    "DREEVV",
  ],
  href: "/#shop-all",
};
