import type { ApiFooterSettings, WorkingHoursDay, WorkingHoursDisplay } from "@/lib/api";

// Kontakt podaci i radno vreme iz panela (Podešavanja → Sajt)

/** „+381 35 8814 077“ → „tel:+381358814077“ */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** Stari zapisi umesto praznog linka imaju „#“ */
export const socialLink = (url: string | null | undefined) => (url && url !== "#" ? url : "");

/** „Pon — Pet 08:00 — 18:00, Subota 08:00 — 14:00“; zatvoreni dani se izostavljaju */
export const hoursText = (hours: WorkingHoursDisplay[]) =>
  hours.filter((h) => h.isOpen).map((h) => `${h.days} ${h.hours}`).join(", ");

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Radno vreme za Google: dani sa istim vremenom idu zajedno */
export function openingHours(days: WorkingHoursDay[]) {
  const groups = new Map<string, { "@type": string; dayOfWeek: string[]; opens: string; closes: string }>();
  for (const d of days) {
    if (!d.isOpen || !d.openTime || !d.closeTime) continue;
    const key = `${d.openTime}-${d.closeTime}`;
    const group = groups.get(key) ?? { "@type": "OpeningHoursSpecification", dayOfWeek: [], opens: d.openTime, closes: d.closeTime };
    group.dayOfWeek.push(DAYS[d.dayOfWeek - 1]);
    groups.set(key, group);
  }
  return [...groups.values()];
}

/** Kontakt strana sa već upisanim artiklom u poruci */
export const contactHref = (name: string, sku?: string | null) =>
  `/kontakt?artikal=${encodeURIComponent(sku ? `${name} (šifra ${sku})` : name)}#poruka`;

/** „35210 Svilajnac, Srbija“ → poštanski broj i mesto */
export function postalAddress(s: ApiFooterSettings) {
  const [, postalCode, place] = /^\s*(\d{5})?\s*([^,]*)/.exec(s.city) ?? [];
  return {
    "@type": "PostalAddress",
    streetAddress: s.street || undefined,
    addressLocality: place?.trim() || "Svilajnac",
    postalCode,
    addressCountry: "RS",
  };
}

const TAGS = "p|strong|em|h3|ul|ol|li|br";

/** Opis iz uređivača u panelu: ostaju samo njegove oznake, bez atributa; sve ostalo se uklanja */
export const richTextHtml = (value: string) =>
  value
    .replace(new RegExp(`<(/?)(${TAGS})(?:\\s[^<>]*)?/?>`, "gi"), "<$1$2>")
    .replace(new RegExp(`<(?!/?(?:${TAGS})>)[^<>]*>`, "gi"), "")
    .replace(new RegExp(`<(?!/?(?:${TAGS})>)`, "gi"), "&lt;");
