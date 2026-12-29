import { NextResponse, type NextRequest } from "next/server";

// Strane kataloga se šalju u delovima, pa kad počne ispis više nije moguće vratiti 404 ili preusmerenje.
// Zato se adresa proverava ovde, pre strane: stara vodi na novu (308), nepostojeća dobija pravi 404.

const API = process.env.NEXT_PUBLIC_API_URL;
const TTL = 60_000;
const MAX_ENTRIES = 5000;
const cache = new Map<string, { path: string | null; until: number }>();

/** Važeća putanja, null kad strana ne postoji, undefined kad provera nije uspela. */
async function resolve(path: string, brandId: string | null): Promise<string | null | undefined> {
  const key = `${path}?${brandId ?? ""}`;
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.path;
  try {
    const qs = new URLSearchParams({ path });
    if (brandId) qs.set("brandId", brandId);
    const res = await fetch(`${API}/seo/resolve?${qs}`, { cache: "no-store", signal: AbortSignal.timeout(3000) });
    if (!res.ok) return undefined;
    const found = ((await res.json()) as { data: { path: string | null } }).data.path;
    if (cache.size >= MAX_ENTRIES) cache.clear();
    cache.set(key, { path: found, until: Date.now() + TTL });
    return found;
  } catch {
    return undefined;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  let brandId: string | null = null;
  if (pathname === "/proizvodi") {
    // Stara adresa brenda: /proizvodi?brendovi=ID. Uz pretragu i „Novo“ je brendovi običan filter.
    brandId = searchParams.get("brendovi");
    if (!brandId || brandId.includes(",") || searchParams.get("q") || searchParams.get("sort") === "novo") return NextResponse.next();
  }
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    path = pathname;
  }
  const found = await resolve(path, brandId);
  if (found === undefined || found === path) return NextResponse.next();
  if (found === null) return brandId ? NextResponse.next() : NextResponse.rewrite(new URL("/nije-pronadjeno", request.url));

  const target = new URL(found, request.url);
  target.search = request.nextUrl.search;
  if (brandId) target.searchParams.delete("brendovi");
  return NextResponse.redirect(target, 308);
}

export const config = {
  matcher: [
    {
      source: "/(proizvodi|brend)/:path*",
      missing: [{ type: "header", key: "next-router-prefetch" }],
    },
  ],
};
