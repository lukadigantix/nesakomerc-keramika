import type { Metadata } from "next";

/** Adresa sajta za kanonske adrese, mapu sajta i strukturisane podatke. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://nesakomerckeramika.com").replace(/\/$/, "");
export const SITE_NAME = "Neša Komerc Keramika";
const OG_IMAGE = { url: "/og-image.jpg", width: 1200, height: 630, alt: "Neša Komerc Keramika — salon keramike u Svilajncu" };

export const absoluteUrl = (path: string) => (/^https?:/.test(path) ? path : `${SITE_URL}${path}`);

// ─── Automatski naslov i opis ────────────────────────────────────────────────
// Isto pravilo je u panelu u lib/seo.ts (pregled „kako izgleda na Google-u“); ko menja jedno, menja i drugo.

const MAX = 160;

export const plainText = (html: string | null | undefined) =>
  (html ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

const clip = (text: string) => (text.length <= MAX ? text : `${text.slice(0, text.lastIndexOf(" ", MAX - 1)).replace(/[\s,.;:–—-]+$/, "")}…`);

export function autoSeo(
  type: "product" | "category" | "brand",
  item: { name: string; category?: string | null; description?: string | null }
): { title: string; description: string } {
  const own = plainText(item.description);
  if (type === "product") {
    const suffix = "Kupite online uz brzu dostavu širom Srbije.";
    const text = own || `${item.name}${item.category ? `, ${item.category}` : ""}.`;
    return {
      title: `${item.name}${item.category ? ` — ${item.category}` : ""} | ${SITE_NAME}`,
      description: text.length + suffix.length + 1 <= MAX ? `${text}${/[.!?]$/.test(text) ? "" : "."} ${suffix}` : clip(text),
    };
  }
  if (type === "category") {
    return {
      title: `${item.name} — Keramika i kupatilska oprema | ${SITE_NAME}`,
      description: clip(own || `${item.name}: pogledajte ponudu i cene vodećih brendova. Brza dostava širom Srbije i salon u Svilajncu.`),
    };
  }
  return {
    title: `${item.name} — proizvodi i cene | ${SITE_NAME}`,
    description: clip(own || `${item.name} proizvodi za kupatilo i enterijer, sa cenama i dostupnošću. Brza dostava širom Srbije i salon u Svilajncu.`),
  };
}

// ─── Metapodaci strane ───────────────────────────────────────────────────────

interface PageSeo {
  /** Ceo naslov, sa imenom sajta */
  title: string;
  description: string;
  /** Kanonska putanja */
  path: string;
  image?: string | null;
}

export function pageMetadata({ title, description, path, image }: PageSeo): Metadata {
  const images = image ? [{ url: image, alt: title }] : [OG_IMAGE];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", locale: "sr_RS", siteName: SITE_NAME, title, description, url: path, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

type ListParams = Record<string, string | undefined>;
const FILTER_PARAMS = ["atributi", "brendovi", "cena_min", "cena_max", "sort", "per_page"];

/** Liste: svaka strana ima svoju kanonsku adresu, a filtriran ili sortiran prikaz upućuje na osnovnu. */
export function listMetadata(seo: PageSeo, params: ListParams): Metadata {
  const page = parseInt(params.stranica ?? "1", 10);
  if (!(page > 1) || FILTER_PARAMS.some((k) => params[k])) return pageMetadata(seo);
  return pageMetadata({ ...seo, title: `${seo.title} – strana ${page}`, path: `${seo.path}?stranica=${page}` });
}

// ─── Strukturisani podaci (schema.org) ───────────────────────────────────────

export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, item: absoluteUrl(s.path) })),
});

export const itemListLd = (items: { name: string; path: string }[], from = 1) =>
  items.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        itemListElement: items.map((p, i) => ({ "@type": "ListItem", position: from + i, url: absoluteUrl(p.path), name: p.name })),
      }
    : null;

/** Kao u Uslovima korišćenja: 14 dana, troškove vraćanja snosi kupac. */
export const RETURN_POLICY_LD = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "RS",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 14,
  returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
  merchantReturnLink: `${SITE_URL}/uslovi-koristenja`,
};

/** EAN sa ispravnom kontrolnom cifrom, inače undefined. */
export function validGtin(raw?: string): string | undefined {
  const d = (raw ?? "").replace(/\D/g, "");
  if (![8, 12, 13, 14].includes(d.length)) return undefined;
  const sum = [...d.slice(0, -1)].reverse().reduce((s, c, i) => s + Number(c) * (i % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === Number(d.at(-1)) ? d : undefined;
}
