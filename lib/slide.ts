import type { ApiSlide } from "@/lib/api";
import { SITE_URL } from "@/lib/seo";

// Izgled slajda; panel ima ista pravila u pregledu (podesavanja/slider)
const DEFAULT_FADE = "#1d1d1f";
const DEFAULT_BUTTON = "#e11d1b";

/** „#abc“ → „#aabbcc“; sve što nije boja postaje podrazumevana */
function hex(value: string | null | undefined, fallback: string): string {
  if (!value || !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) return fallback;
  return value.length === 4 ? `#${[...value.slice(1)].map((c) => c + c).join("")}` : value;
}

/** Taman tekst kad #111111 na toj boji ima bolji kontrast od belog */
function isLight(color: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) ** 2 > 1.05 * 0.0556;
}

export function slideLook(slide: ApiSlide) {
  const color = hex(slide.fadeColor, DEFAULT_FADE);
  // Slika bez teksta je gotov baner, pa preko nje nema prelaza
  const hasText = Boolean(slide.logoUrl || slide.badgeText || slide.kicker || slide.title || slide.subtitle);
  return {
    hasText,
    light: hasText && isLight(color),
    fade: `linear-gradient(90deg, ${color} 0%, ${color}e6 35%, ${color}00 80%)`,
    fadeOpacity: (slide.fadeOpacity ?? 100) / 100,
  };
}

/** Boje dugmeta; dok boja teksta nije izabrana, bira se ona koja se čita na boji dugmeta */
export function slideButton(slide: ApiSlide) {
  const backgroundColor = hex(slide.buttonColor, DEFAULT_BUTTON);
  return { backgroundColor, color: hex(slide.buttonTextColor, isLight(backgroundColor) ? "#111111" : "#ffffff") };
}

/** Link slajda: naš domen postaje putanja na sajtu, a tuđi sajt ide u novi tab */
export function slideLink(url: string | null | undefined): { href: string; external: boolean } | null {
  const value = url?.trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) return /^(\/|#|mailto:|tel:)/i.test(value) ? { href: value, external: value.startsWith("//") } : null;
  try {
    const { host, pathname, search, hash } = new URL(value);
    const bare = (h: string) => h.replace(/^www\./, "");
    if (bare(host) === bare(new URL(SITE_URL).host)) return { href: pathname + search + hash, external: false };
    return { href: value, external: true };
  } catch {
    return null;
  }
}
