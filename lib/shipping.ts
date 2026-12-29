// Client-safe shipping API — no "use cache" directives so this can be
// imported from Client Components (e.g. useEffect fetches).

export interface ApiShippingMethod {
  id: string;
  type: "pickup" | "courier" | string;
  name: string;
  description: string | null;
  price: string;
  freeAbove: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface ApiListResponse<T> {
  success: boolean;
  data: T[];
}

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function getShippingMethods(): Promise<ApiListResponse<ApiShippingMethod>> {
  const res = await fetch(`${BASE_URL}/shipping-methods`);
  if (!res.ok) throw new Error(`Failed to fetch shipping methods: ${res.status}`);
  return res.json();
}

/** Koji od ovih artikala mogu samo lično da se preuzmu (podešava se na kategoriji u panelu) */
export async function getPickupOnlyIds(productIds: string[]): Promise<string[]> {
  const res = await fetch(`${BASE_URL}/shipping-methods/pickup-only`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productIds }),
  });
  if (!res.ok) throw new Error(`Failed to check pickup-only products: ${res.status}`);
  return (await res.json()).data;
}

/** Cena svakog načina dostave za ove artikle; null = nema cene transporta, pa se način ne nudi. Stari bekend ne zna za cenovnik, tada važi redovna cena. */
export async function getShippingQuote(items: { productId: string; quantity: number }[]): Promise<Record<string, number | null>> {
  const res = await fetch(`${BASE_URL}/shipping-methods/quote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  });
  if (res.status === 404) return {};
  if (!res.ok) throw new Error(`Failed to quote shipping: ${res.status}`);
  return (await res.json()).data;
}
