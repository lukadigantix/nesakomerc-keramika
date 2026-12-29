import type { ApiProduct } from "./api";
import { fixImageUrl, formatPrice } from "./utils";
const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export interface SavedProduct {
  id: string;
  productId: string;
  product: ApiProduct;
}

/** Podaci za ProductCard; cena i oznake kao u listama artikala */
export function savedCard(p: ApiProduct) {
  const special = p.clearancePrice ?? p.salePrice;
  const discount = p.clearanceDiscountPercent || p.saleDiscountPercent;
  return {
    product: {
      id: p.id,
      name: p.name,
      category: p.category?.name ?? "",
      price: formatPrice(special ?? p.price),
      originalPrice: special ? formatPrice(p.price) : undefined,
      image: p.images?.[0] ? fixImageUrl(p.images[0]) : "/images/img4.avif",
    },
    href: `/proizvodi/${p.category?.slug ?? ""}/${p.slug}`,
    badge: discount ? `−${discount}%` : undefined,
    badges: p.badges?.map((b) => ({ ...b, badgeUrl: b.badgeUrl && fixImageUrl(b.badgeUrl) })),
    stock: p.stock,
    inStock: p.inStock,
    contactOnly: p.contactOnly,
  };
}

export async function getSavedProducts(token: string): Promise<SavedProduct[]> {
  const r = await fetch(`${BASE_URL}/saved-products`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!r.ok) return [];
  const data = await r.json();
  return data?.data ?? [];
}

export async function isSaved(productId: string, token: string): Promise<boolean> {
  const r = await fetch(`${BASE_URL}/saved-products/${productId}/is-saved`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!r.ok) return false;
  const data = await r.json();
  return data?.data?.saved === true;
}

export async function addToWishlist(productId: string, token: string): Promise<void> {
  await fetch(`${BASE_URL}/saved-products`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ productId }),
  });
}

export async function removeFromWishlist(productId: string, token: string): Promise<void> {
  await fetch(`${BASE_URL}/saved-products/${productId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}
