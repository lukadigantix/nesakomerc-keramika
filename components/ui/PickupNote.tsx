import { MapPin } from "lucide-react";
import type { CartItem } from "@/lib/cart";

/** Zašto kupac ne može da izabere dostavu. */
export default function PickupNote({ pickupItems, items, unavailable }: { pickupItems: CartItem[]; items: CartItem[]; unavailable: boolean }) {
  if (!pickupItems.length) return null;
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
      <MapPin size={15} strokeWidth={1.8} className="mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="font-semibold">Samo lično preuzimanje</p>
        {pickupItems.length === items.length ? (
          <p>Artikle iz korpe ne šaljemo, preuzimate ih lično.</p>
        ) : (
          <>
            <p>Ove artikle ne šaljemo, pa celu narudžbinu preuzimate lično:</p>
            <ul className="mt-1 list-disc pl-4">
              {pickupItems.map((i) => <li key={i.id} className="wrap-break-word">{i.name}</li>)}
            </ul>
            <p className="mt-1">Ostale artikle možete da poručite posebno, sa dostavom.</p>
          </>
        )}
        {unavailable && <p className="mt-1 font-semibold">Preuzimanje trenutno nije moguće poručiti preko sajta. Pozovite nas.</p>}
      </div>
    </div>
  );
}
