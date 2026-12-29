import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format a decimal price string from the API into Serbian locale display.
 * e.g. "13645.00" → "13.645 RSD"
 */
export function formatPrice(price: string | number): string {
  const num = typeof price === "string" ? parseFloat(price) : price;
  if (isNaN(num)) return String(price);
  return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " RSD";
}

const IMAGE_BASE =
  process.env.NEXT_PUBLIC_IMAGE_BASE_URL ?? "https://api.nesakomerckeramika.com";

const IMAGE_ORIGIN_RE = /^https?:\/\/[^/]+(?=\/uploads\/)/;

export function fixImageUrl(url: string): string {
  return url.trim().replace(IMAGE_ORIGIN_RE, IMAGE_BASE);
}

/** „1 artikal“, „3 artikla“, „220 artikala“ */
export function countProducts(n: number): string {
  const word = n % 10 === 1 && n % 100 !== 11 ? "artikal" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "artikla" : "artikala";
  return `${n} ${word}`;
}
