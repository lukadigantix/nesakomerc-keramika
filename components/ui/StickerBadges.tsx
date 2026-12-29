import type { ApiBadge } from "@/lib/api";

// Stikeri sa nazivom, bez slike. AKCIJA se izostavlja kada na artiklu već stoji popust.
export function StickerPills({ badges, hasDiscount }: { badges?: ApiBadge[]; hasDiscount: boolean }) {
  return (badges ?? [])
    .filter((b) => !b.badgeUrl && !(b.code === "akcija" && hasDiscount))
    .map((b) => (
      <span
        key={b.code}
        className="px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide text-white"
        style={{ backgroundColor: b.code === "akcija" ? "#e11d1b" : b.code === "preporuka" ? "#b45309" : "#18181b" }}
      >
        {b.name}
      </span>
    ));
}

// Stikeri čija je značka otpremljena u panelu
export function StickerImages({ badges }: { badges?: ApiBadge[] }) {
  return (badges ?? [])
    .filter((b) => b.badgeUrl)
    .map((b) => (
      // SVG i male slike: next/image ovde ništa ne dobija
      // eslint-disable-next-line @next/next/no-img-element
      <img key={b.code} src={b.badgeUrl!} alt={b.name} title={b.name} loading="lazy" className="w-14 h-14 object-contain" />
    ));
}
