import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getSitemapPages } from "@/lib/api";
import { SITE_URL } from "@/lib/seo";

const STATIC: [path: string, changeFrequency: "daily" | "weekly" | "monthly" | "yearly", priority: number][] = [
  ["/", "daily", 1],
  ["/proizvodi", "daily", 0.9],
  ["/akcija", "daily", 0.8],
  ["/rasprodaja", "daily", 0.8],
  ["/nasi-brendovi", "weekly", 0.7],
  ["/o-nama", "monthly", 0.6],
  ["/kontakt", "monthly", 0.6],
  ["/reklamacije", "monthly", 0.4],
  ["/politika-privatnosti", "yearly", 0.3],
  ["/uslovi-koristenja", "yearly", 0.3],
];
const PRIORITY = { category: 0.8, brand: 0.7, product: 0.7 };

// Kad bekend ne odgovori, mapa vraća grešku i Google pokušava ponovo; mapa bez artikala bi bila gora.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const pages = await getSitemapPages();
  return [
    ...STATIC.map(([path, changeFrequency, priority]) => ({ url: `${SITE_URL}${path}`, changeFrequency, priority })),
    ...pages.map((p) => ({
      url: encodeURI(`${SITE_URL}${p.path}`),
      lastModified: new Date(p.updatedAt),
      changeFrequency: "weekly" as const,
      priority: PRIORITY[p.type],
    })),
  ];
}
