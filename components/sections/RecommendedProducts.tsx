import { getProducts } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import ProductCarousel from "@/components/ui/ProductCarousel";

export default async function RecommendedProducts() {
  const { data: source } = await getProducts({ limit: 24 });

  const items = source.filter((p) => p.inStock).slice(0, 12).map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category?.name ?? "",
    price: formatPrice(p.salePrice ?? p.price),
    originalPrice: p.salePrice ? formatPrice(p.price) : undefined,
    image: p.images[0] ?? "/images/img4.avif",
    badges: p.badges,
    stock: p.stock,
    inStock: p.inStock,
    contactOnly: p.contactOnly,
    badge: (p.saleDiscountPercent ?? 0) > 0 ? `−${p.saleDiscountPercent}%` : p.salePrice ? "Akcija" : undefined,
    href: `/proizvodi/${p.category?.slug ?? ""}/${p.slug}`,
  }));

  return (
    <ProductCarousel
      items={items}
      subtitle="Izdvajamo"
      title="Preporučeni proizvodi"
      viewAllHref="/proizvodi"
      viewAllLabel="Svi proizvodi"
    />
  );
}
