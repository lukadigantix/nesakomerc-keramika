import Link from "next/link";
import { notFound } from "next/navigation";
import Wrapper from "@/components/layout/Wrapper";
import { getProducts, getCategories, getCategoryBySlug, getActiveBrands, fixImageUrl } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import ProductCard from "@/components/ui/ProductCard";
import Pagination from "@/components/ui/Pagination";
import ProductGridClient from "@/components/ui/ProductGridClient";
import PriceRangeFilter from "@/components/ui/PriceRangeFilter";
import { matchesSpecs, parseSelectedSpecs, specFilters, withFilterSpecs } from "@/lib/spec-filters";
import AttributeFilter from "@/components/ui/AttributeFilter";
import BrandFilter from "@/components/ui/BrandFilter";
import MobileFilterDrawer from "@/components/ui/MobileFilterDrawer";
import JsonLd from "@/components/JsonLd";
import { autoSeo, breadcrumbLd, itemListLd, listMetadata } from "@/lib/seo";
import { Suspense } from "react";

type Search = { stranica?: string; atributi?: string; cena_min?: string; cena_max?: string; brendovi?: string; sort?: string; per_page?: string };

export async function generateMetadata({ params, searchParams }: { params: Promise<{ kategorija: string }>; searchParams: Promise<Search> }) {
  const { kategorija } = await params;
  try {
    const { data: category } = await getCategoryBySlug(kategorija);
    const auto = autoSeo("category", category);
    return listMetadata(
      {
        title: category.seoTitle || auto.title,
        description: category.seoDescription || auto.description,
        path: `/proizvodi/${category.slug}`,
        image: category.imageUrl && fixImageUrl(category.imageUrl),
      },
      await searchParams
    );
  } catch {
    return {};
  }
}

export default async function KategorijaPage({
  params,
  searchParams,
}: {
  params: Promise<{ kategorija: string }>;
  searchParams: Promise<Search>;
}) {
  const { kategorija } = await params;
  const { stranica, atributi, cena_min, cena_max, brendovi, sort, per_page } = await searchParams;
  const currentPage = Math.max(1, parseInt(stranica ?? "1", 10));
  const perPage = per_page === "24" ? 24 : 12;
  const selectedBrandIds = brendovi?.split(",").filter(Boolean) ?? [];
  const minPrice = cena_min ? Number(cena_min) : undefined;
  const maxPrice = cena_max ? Number(cena_max) : undefined;

  let category;
  try {
    const res = await getCategoryBySlug(kategorija);
    category = res.data;
  } catch {
    notFound();
  }


  const [categoriesRes, brandsRes, allCatProductsRes] = await Promise.all([
    getCategories(),
    getActiveBrands(),
    getProducts({ categoryId: category.id, limit: 999 }),
  ]);

  // --- Client-side filtering ---
  const allCatProducts = withFilterSpecs(allCatProductsRes.data.filter((p) => p.inStock));
  const categories = categoriesRes.data;
  const subcategories = categories.filter((cat) => cat.parentId === category.id);

  // Brendovi: samo oni koji se pojavljuju u proizvodima ove kategorije
  const categoryBrandIds = new Set(allCatProducts.map((p) => p.brandId));
  const filteredBrands = brandsRes.data.filter((b) => categoryBrandIds.has(b.id));
  const brandObjects = filteredBrands.map((b) => ({ id: b.id, name: b.name }));

  // Parse selections from URL: format is "AttrName|value,AttrName|value"
  // This unambiguously encodes both the attribute group and the value.
  const selectedPairs = parseSelectedSpecs(atributi);


  const categoryAttributes = specFilters(allCatProducts);

  const matchesAttrFilter = (p: typeof allCatProducts[0]) => matchesSpecs(p, selectedPairs);

  let filtered = allCatProducts;
  if (selectedPairs.length) filtered = filtered.filter(matchesAttrFilter);
  if (selectedBrandIds.length) filtered = filtered.filter((p) => selectedBrandIds.includes(p.brandId));
  if (minPrice !== undefined) filtered = filtered.filter((p) => parseFloat(p.price) >= minPrice);
  if (maxPrice !== undefined) filtered = filtered.filter((p) => parseFloat(p.price) <= maxPrice);

  const effectivePrice = (p: typeof allCatProducts[0]) =>
    parseFloat(p.clearancePrice ?? p.salePrice ?? p.price);

  if (sort === "cena_asc") {
    filtered = [...filtered].sort((a, b) => effectivePrice(a) - effectivePrice(b));
  } else if (sort === "cena_desc") {
    filtered = [...filtered].sort((a, b) => effectivePrice(b) - effectivePrice(a));
  } else if (sort === "naziv_asc") {
    filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name, "sr"));
  } else if (sort === "naziv_desc") {
    filtered = [...filtered].sort((a, b) => b.name.localeCompare(a.name, "sr"));
  }

  const total = filtered.length;
  const totalPages = Math.ceil(total / perPage) || 1;
  const products = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);

  // Faceted counts per attribute (leave-one-out: show what would match if THIS attr's filter is lifted)
  const attrValueCounts: Record<string, Record<string, number>> = {};
  for (const attr of categoryAttributes) {
    // Base: products matching all filters EXCEPT this attribute's selections
    const otherPairs = selectedPairs.filter((p) => p.attrName !== attr.name);
    let facetBase = allCatProducts;
    if (otherPairs.length) facetBase = facetBase.filter((p) => matchesSpecs(p, otherPairs));
    if (selectedBrandIds.length) facetBase = facetBase.filter((p) => selectedBrandIds.includes(p.brandId));
    if (minPrice !== undefined) facetBase = facetBase.filter((p) => parseFloat(p.price) >= minPrice);
    if (maxPrice !== undefined) facetBase = facetBase.filter((p) => parseFloat(p.price) <= maxPrice);

    const groupCounts: Record<string, number> = {};
    const seen = new Set<string>();
    for (const p of facetBase) {
      for (const spec of p.specifications) {
        if (spec.key === attr.name) {
          const uid = `${p.id}::${spec.value}`;
          if (!seen.has(uid)) {
            seen.add(uid);
            groupCounts[spec.value] = (groupCounts[spec.value] ?? 0) + 1;
          }
        }
      }
    }
    attrValueCounts[attr.id] = groupCounts;
  }

  // Selected values encoded as "AttrName|value" for passing to AttributeFilter
  const selectedAttrEncoded = selectedPairs.map(({ attrName, value }) => `${attrName}|${value}`);
  const selectedEncodedSet = new Set(selectedAttrEncoded);

  // Hide attribute values with 0 results (unless currently selected)
  const facetedAttributes = categoryAttributes
    .map((a) => ({
      ...a,
      values: a.values.filter(
        (v) => selectedEncodedSet.has(`${a.name}|${v.value}`) || (attrValueCounts[a.id]?.[v.value] ?? 0) > 0
      ),
    }))
    .filter((a) => a.values.length > 0);

  // Faceted brand counts (based on products filtered by attr + price, not brand)
  const brandCounts: Record<string, number> = {};
  {
    let brandBase = allCatProducts;
    if (selectedPairs.length) brandBase = brandBase.filter(matchesAttrFilter);
    if (minPrice !== undefined) brandBase = brandBase.filter((p) => parseFloat(p.price) >= minPrice);
    if (maxPrice !== undefined) brandBase = brandBase.filter((p) => parseFloat(p.price) <= maxPrice);
    for (const p of brandBase) {
      const b = filteredBrands.find((br) => br.id === p.brandId);
      if (b) brandCounts[b.name] = (brandCounts[b.name] ?? 0) + 1;
    }
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#fafafa" }}>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Početna", path: "/" },
            { name: "Svi proizvodi", path: "/proizvodi" },
            { name: category.name, path: `/proizvodi/${category.slug}` },
          ]),
          itemListLd(products.map((p) => ({ name: p.name, path: `/proizvodi/${p.category?.slug ?? category.slug}/${p.slug}` })), (currentPage - 1) * perPage + 1),
        ]}
      />
      {/* Hero banner */}
      <div className="pt-28 pb-8" style={{ background: "linear-gradient(to right, #e11d1b, #f97316)" }}>
        <Wrapper>
          <div className="flex items-center gap-2 text-xs mb-6" style={{ color: "rgba(255,255,255,0.6)" }}>
            <Link href="/" className="hover:text-white transition-colors duration-150">Početna</Link>
            <span>/</span>
            <Link href="/proizvodi" className="hover:text-white transition-colors duration-150">Svi proizvodi</Link>
            <span>/</span>
            <span className="text-white">{category.name}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">{category.name}</h1>
          <p className="text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>{total} proizvoda u kategoriji</p>
        </Wrapper>
      </div>

      <div className="pt-10 pb-12">
      <Wrapper>
        <div className="flex gap-12">
          {/* Filters sidebar */}
          <aside className="hidden min-[1330px]:flex w-56 shrink-0 flex-col gap-0 pt-[49px]">
            {/* Podkategorije */}
            {subcategories.length > 0 && (
              <div className="pb-3" style={{ borderBottom: "1px solid #d3d3d3" }}>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400 mb-2">Podkategorije</p>
                <nav className="flex flex-col">
                  {subcategories.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/proizvodi/${cat.slug}`}
                      className="flex items-center justify-between py-1.5 text-sm text-zinc-500 hover:text-zinc-950 transition-colors duration-150 group"
                    >
                      <span>{cat.name}</span>
                      <span className="text-xs text-zinc-400 group-hover:text-zinc-500 transition-colors duration-150 tabular-nums ml-2 shrink-0"></span>
                    </Link>
                  ))}
                </nav>
              </div>
            )}

            <Suspense><PriceRangeFilter /></Suspense>
            <Suspense><BrandFilter brands={brandObjects} selectedBrandIds={selectedBrandIds} counts={brandCounts} /></Suspense>
            <Suspense><AttributeFilter attributes={facetedAttributes} selectedValues={selectedAttrEncoded} countsPerAttr={attrValueCounts} /></Suspense>
          </aside>

          {/* Main */}
          <ProductGridClient
            products={products.map((p) => ({
              id: p.id,
              name: p.name,
              category: p.category?.name ?? category.name,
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
            hasActiveFilters={selectedAttrEncoded.length > 0 || selectedBrandIds.length > 0 || !!cena_min || !!cena_max}
            resetHref={`/proizvodi/${kategorija}`}
            filterTrigger={
              <MobileFilterDrawer>
                <Suspense key="price"><PriceRangeFilter /></Suspense>
                <Suspense key="brand"><BrandFilter brands={brandObjects} selectedBrandIds={selectedBrandIds} counts={brandCounts} /></Suspense>
                <Suspense key="attr"><AttributeFilter attributes={facetedAttributes} selectedValues={selectedAttrEncoded} countsPerAttr={attrValueCounts} /></Suspense>
              </MobileFilterDrawer>
            }
            pagination={
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                buildHref={(p) => {
                  const params = new URLSearchParams();
                  params.set("stranica", String(p));
                  if (selectedAttrEncoded.length) params.set("atributi", selectedAttrEncoded.join(","));
                  if (selectedBrandIds.length) params.set("brendovi", selectedBrandIds.join(","));
                  if (cena_min) params.set("cena_min", cena_min);
                  if (cena_max) params.set("cena_max", cena_max);
                  if (sort) params.set("sort", sort);
                  if (per_page) params.set("per_page", per_page);
                  return `/proizvodi/${kategorija}?${params.toString()}`;
                }}
              />
            }
          />
        </div>
      </Wrapper>
      </div>
    </div>
  );
}
