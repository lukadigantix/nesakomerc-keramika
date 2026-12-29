import { Barlow, Geist, Inter } from "next/font/google";
import type { CSSProperties } from "react";

// Fontovi koje admin bira za tekst slajda; prazno = Poppins, font sajta.
// Isti ključevi su u SLIDE_FONTS na bekendu i u lib/slide-fonts.ts u panelu. Preuzimaju se tek kad ih slajd koristi.
const geist = Geist({ subsets: ["latin", "latin-ext"], display: "swap", preload: false });
const barlow = Barlow({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], display: "swap", preload: false });
const inter = Inter({ subsets: ["latin", "latin-ext"], display: "swap", preload: false });

const FAMILIES: Record<string, string> = {
  geist: geist.style.fontFamily,
  barlow: barlow.style.fontFamily,
  inter: inter.style.fontFamily,
};

export function slideFontStyle(key: string | null | undefined): CSSProperties | undefined {
  const fontFamily = key ? FAMILIES[key] : undefined;
  return fontFamily ? { fontFamily } : undefined;
}
