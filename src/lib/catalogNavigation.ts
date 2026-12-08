import type { StoreCategory } from "@/src/config/store";

export type CatalogCategoryTarget = "All" | StoreCategory;

export interface CatalogNavigationPayload {
  category: CatalogCategoryTarget;
  subCategory?: string;
  gender?: "men" | "women" | "unisex";
}

export const CATALOG_SELECT_EVENT = "dreevv:catalog-select";

let pendingSelection: CatalogNavigationPayload | null = null;

export function setPendingCatalogSelection(payload: CatalogNavigationPayload) {
  pendingSelection = payload;
}

export function consumePendingCatalogSelection(): CatalogNavigationPayload | null {
  const current = pendingSelection;
  pendingSelection = null;
  return current;
}

export function dispatchCatalogSelection(payload: CatalogNavigationPayload) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<CatalogNavigationPayload>(CATALOG_SELECT_EVENT, {
      detail: payload,
    })
  );
}
