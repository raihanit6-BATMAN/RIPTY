import { revalidatePath } from "next/cache";

/**
 * Triggers instant Next.js cache invalidation across the live storefront
 * whenever an admin creates/updates/deletes products, inventory, settings,
 * categories, collections, looks, or completes a POS sale/return.
 */
export function revalidateStorefront(productSlugs: string[] = []) {
  try {
    revalidatePath("/", "layout");
    revalidatePath("/shop");
    for (const slug of productSlugs) {
      if (slug) {
        revalidatePath(`/product/${slug}`);
      }
    }
  } catch {
    // Ignore outside request context (e.g. seed script)
  }
}
