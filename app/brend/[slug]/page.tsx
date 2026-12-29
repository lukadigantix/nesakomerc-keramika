import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Wrapper from "@/components/layout/Wrapper";
import JsonLd from "@/components/JsonLd";
import AttributeFilter from "@/components/ui/AttributeFilter";
import MobileFilterDrawer from "@/components/ui/MobileFilterDrawer";
import Pagination from "@/components/ui/Pagination";
import PriceRangeFilter from "@/components/ui/PriceRangeFilter";
import ProductGridClient from "@/components/ui/ProductGridClient";
import { getBrandBySlug, getProducts } from "@/lib/api";
import { autoSeo, breadcrumbLd, itemListLd, listMetadata, plainText } from "@/lib/seo";
import { matchesSpecs, parseSelectedSpecs, specFilters, withFilterSpecs } from "@/lib/spec-filters";
import { formatPrice } from "@/lib/utils";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ stranica?: string; atributi?: string; cena_min?: string; cena_max?: string; sort?: string; per_page?: string }>;
}

export async function generateMetadata({ params, searchParams }: Props) {
  const brand = await getBrandBySlug((await params).slug).catch(() => undefined);
  if (!brand) return {};
  const auto = autoSeo("brand", brand);
  return listMetadata(
    { title: brand.seoTitle || auto.title, description: brand.seoDescription || auto.description, path: `/brend/${brand.slug}` },
    await searchParams
  );
}

export default async function BrendPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { stranica, atributi, cena_min, cena_max, sort, per_page } = await searchParams;
  const perPage = per_page === "24" ? 24 : 12;
  const currentPage = Math.max(1, parseInt(stranica ?? "1", 10));
  const minPrice = cena_min ? Number(cena_min) : undefined;
  const maxPrice = cena_max ? Number(cena_max) : undefined;

  const selectedPairs = parseSelectedSpecs(atributi);

  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();
  const allBrandRes = await getProducts({ brandId: brand.id, limit: 2000 });
  const allBrandProducts = withFilterSpecs(allBrandRes.data.filter((p) => p.inStock));

  const brandAttributes = specFilters(allBrandProducts);

  const matchesAttrFilter = (p: (typeof allBrandProducts)[0]) => matchesSpecs(p, selectedPairs);

  let filtered = allBrandProducts;
  if (selectedPairs.length) filtered = filtered.filter(matchesAttrFilter);
  if (minPrice !== undefined) filtered = filtered.filter((p) => parseFloat(p.price) >= minPrice);
  if (maxPrice !== undefined) filtered = filtered.filter((p) => parseFloat(p.price) <= maxPrice);

  const effectivePrice = (p: (typeof filtered)[0]) => parseFloat(p.clearancePrice ?? p.salePrice ?? p.price);
  if (sort === "cena_asc") filtered = [...filtered].sort((a, b) => effectivePrice(a) - effectivePrice(b));
  else if (sort === "cena_desc") filtered = [...filtered].sort((a, b) => effectivePrice(b) - effectivePrice(a));
  else if (sort === "naziv_asc") filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name, "sr"));
  else if (sort === "naziv_desc") filtered = [...filtered].sort((a, b) => b.name.localeCompare(a.name, "sr"));

  const total = filtered.length;
  const totalPages = Math.ceil(total / perPage) || 1;
  const products = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);

  const attrValueCounts: Record<string, Record<string, number>> = {};
  for (const attr of brandAttributes) {
    const otherPairs = selectedPairs.filter((p) => p.attrName !== attr.name);
    let facetBase = allBrandProducts;
    if (otherPairs.length) facetBase = facetBase.filter((p) => matchesSpecs(p, otherPairs));
    if (minPrice !== undefined) facetBase = facetBase.filter((p) => parseFloat(p.price) >= minPrice);
    if (maxPrice !== undefined) facetBase = facetBase.filter((p) => parseFloat(p.price) <= maxPrice);
    const groupCounts: Record<string, number> = {};
    const seen = new Set<string>();
    for (const p of facetBase) {
      for (const spec of p.specifications) {
        if (spec.key === attr.name) {
          const uid = `${p.id}::${spec.value}`;
          if (!seen.has(uid)) { seen.add(uid); groupCounts[spec.value] = (groupCounts[spec.value] ?? 0) + 1; }
        }
      }
    }
    attrValueCounts[attr.id] = groupCounts;
  }

  const selectedAttrEncoded = selectedPairs.map(({ attrName, value }) => `${attrName}|${value}`);
  const selectedEncodedSet = new Set(selectedAttrEncoded);
  const facetedAttributes = brandAttributes
    .map((a) => ({ ...a, values: a.values.filter((v) => selectedEncodedSet.has(`${a.name}|${v.value}`) || (attrValueCounts[a.id]?.[v.value] ?? 0) > 0) }))
    .filter((a) => a.values.length > 0);

  const hasActiveFilters = selectedAttrEncoded.length > 0 || !!cena_min || !!cena_max;

  const buildBrandHref = (p: number) => {
    const params = new URLSearchParams();
    params.set("stranica", String(p));
    if (selectedAttrEncoded.length) params.set("atributi", selectedAttrEncoded.join(","));
    if (cena_min) params.set("cena_min", cena_min);
    if (cena_max) params.set("cena_max", cena_max);
    if (sort && sort !== "popularnost") params.set("sort", sort);
    if (per_page) params.set("per_page", per_page);
    return `/brend/${brand.slug}?${params.toString()}`;
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#fafafa" }}>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Početna", path: "/" },
            { name: "Naši brendovi", path: "/nasi-brendovi" },
            { name: brand.name, path: `/brend/${brand.slug}` },
          ]),
          itemListLd(products.map((p) => ({ name: p.name, path: `/proizvodi/${p.category?.slug ?? ""}/${p.slug}` })), (currentPage - 1) * perPage + 1),
        ]}
      />
      <div className="pt-28 pb-8" style={{ background: "linear-gradient(to right, #e11d1b, #f97316)" }}>
        <Wrapper>
          <div className="flex items-center gap-2 text-xs mb-6" style={{ color: "rgba(255,255,255,0.6)" }}>
            <Link href="/" className="hover:text-white transition-colors duration-150">Početna</Link>
            <span>/</span>
            <Link href="/nasi-brendovi" className="hover:text-white transition-colors duration-150">Naši brendovi</Link>
            <span>/</span>
            <span className="text-white">{brand.name}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">{brand.name}</h1>
          <p className="text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>{total} proizvoda</p>
          {brand.description && <p className="mt-3 max-w-2xl text-sm text-white/80">{plainText(brand.description)}</p>}
        </Wrapper>
      </div>
      <div className="pt-10 pb-16">
        <Wrapper>
          <div className="flex gap-12">
            <aside className="hidden min-[1330px]:flex w-56 shrink-0 flex-col gap-0 pt-[49px]">
              <Suspense><PriceRangeFilter /></Suspense>
              <Suspense><AttributeFilter attributes={facetedAttributes} selectedValues={selectedAttrEncoded} countsPerAttr={attrValueCounts} /></Suspense>
            </aside>
            <ProductGridClient
              products={products.map((p) => ({
                id: p.id,
                name: p.name,
                category: p.category?.name ?? "",
                price: formatPrice(p.clearancePrice ?? p.salePrice ?? p.price),
                originalPrice: (p.clearancePrice || p.salePrice) ? formatPrice(p.price) : undefined,
                image: p.images[0] ?? "/images/img4.avif",
                badges: p.badges,
                href: `/proizvodi/${p.category?.slug ?? ""}/${p.slug}`,
                badge: (p.clearanceDiscountPercent ?? 0) > 0 ? `−${p.clearanceDiscountPercent}%` : (p.saleDiscountPercent ?? 0) > 0 ? `−${p.saleDiscountPercent}%` : (p.clearancePrice || p.salePrice) ? "Akcija" : undefined,
                stock: p.stock,
                inStock: p.inStock,
                contactOnly: p.contactOnly,
              }))}
              total={total}
              hasActiveFilters={hasActiveFilters}
              resetHref={`/brend/${brand.slug}`}
              filterTrigger={
                <MobileFilterDrawer>
                  <Suspense key="price"><PriceRangeFilter /></Suspense>
                  <Suspense key="attr"><AttributeFilter attributes={facetedAttributes} selectedValues={selectedAttrEncoded} countsPerAttr={attrValueCounts} /></Suspense>
                </MobileFilterDrawer>
              }
              pagination={
                <Pagination currentPage={currentPage} totalPages={totalPages} buildHref={buildBrandHref} />
              }
            />
          </div>
        </Wrapper>
      </div>
    </div>
  );
}
