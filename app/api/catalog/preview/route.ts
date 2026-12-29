import { NextResponse } from "next/server";
import { getLiveCatalogProducts } from "@/src/lib/storefront";

export async function GET() {
  try {
    const products = await getLiveCatalogProducts();
    return NextResponse.json(
      { products },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch {
    return NextResponse.json({ products: [] }, { status: 200 });
  }
}
