import { getProductById } from "@/lib/api";
import type { StockAlertProduct } from "./publisher";

export interface ResolvedAlertProduct extends StockAlertProduct {
  quantity: number;
}

/** Key for a (product, branch) pair: the same id can exist in several branches. */
export function productKey(productId: string, branch?: string | null): string {
  return `${branch ?? ""}:${productId}`;
}

/**
 * Looks the product up in NovusBill (the owner of stock and catalog data); this
 * app only stores the product id with the request.
 */
export async function resolveAlertProduct(
  productId: string,
  branch?: string | null
): Promise<ResolvedAlertProduct | null> {
  const product = await getProductById(productId, branch ?? undefined).catch(() => null);
  if (!product) return null;

  const dop = product.prices?.find((p) => p.currency === "DOP");
  const amount = dop ? (dop.offerPrice && dop.offerPrice > 0 ? dop.offerPrice : dop.priceOut) : undefined;

  return {
    name: product.name,
    slug: product.slug,
    branch: branch ?? null,
    quantity: product.quantity ?? 0,
    price: amount ? `RD$ ${amount.toLocaleString("es-DO")}` : undefined,
  };
}
