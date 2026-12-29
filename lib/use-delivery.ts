"use client";

import { useEffect, useState } from "react";
import { ApiShippingMethod, getPickupOnlyIds, getShippingMethods, getShippingQuote } from "@/lib/shipping";
import type { CartItem } from "@/lib/cart";

/** Načini dostave za korpu. Jedan artikal koji se samo preuzima znači da se cela narudžbina preuzima lično. */
export function useDelivery(items: CartItem[]) {
  const [all, setAll] = useState<ApiShippingMethod[] | null>(null);
  const [chosenId, setSelectedShippingId] = useState<string | null>(null);
  const [pickupIds, setPickupIds] = useState<string[]>([]);
  const [prices, setPrices] = useState<Record<string, number | null> | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    getShippingMethods()
      .then(({ data }) => setAll(data.filter((m) => m.isActive).sort((a, b) => a.sortOrder - b.sortOrder)))
      .catch(() => {/* bez spiska: bekend i dalje proverava narudžbinu */});
  }, [round]);

  const ids = items.map((i) => i.id).sort().join(",");
  useEffect(() => {
    if (!ids) return;
    let stale = false;
    getPickupOnlyIds(ids.split(","))
      .then((found) => { if (!stale) setPickupIds(found); })
      .catch(() => {});
    return () => { stale = true; };
  }, [ids]);

  const lines = items.map((i) => `${i.id}:${i.quantity}`).sort().join(",");
  useEffect(() => {
    if (!lines) return;
    let stale = false;
    getShippingQuote(lines.split(",").map((l) => ({ productId: l.split(":")[0], quantity: Number(l.split(":")[1]) })))
      .then((found) => { if (!stale) setPrices(found); })
      .catch(() => {/* bez cene se kurir ne nudi */});
    return () => { stale = true; };
  }, [lines, round]);

  const pickupItems = items.filter((i) => pickupIds.includes(i.id));
  const pickupOnly = pickupItems.length > 0;
  const shippingMethods = (all ?? [])
    // Kurir se nudi tek kada se zna da svi artikli imaju cenu transporta
    .filter((m) => m.type === "pickup" || (!pickupOnly && prices !== null && prices[m.id] !== null))
    .map((m) => { const price = prices?.[m.id]; return price == null ? m : { ...m, price: price.toFixed(2) }; });
  const selectedMethod = shippingMethods.find((m) => m.id === chosenId) ?? shippingMethods[0] ?? null;

  return {
    shippingMethods,
    selectedMethod,
    setSelectedShippingId,
    /** ponovo učitaj načine i cene dostave */
    refreshDelivery: () => setRound((r) => r + 1),
    pickupItems,
    pickupOnly,
    /** nijedan način dostave nije moguć za ovu korpu */
    unavailable: all !== null && (pickupOnly || prices !== null) && shippingMethods.length === 0,
  };
}
