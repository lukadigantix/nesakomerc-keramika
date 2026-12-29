import Wrapper from "@/components/layout/Wrapper";
import type { ApiAdBanner } from "@/lib/api";

// Reklamni baneri 600×250 iz panela (Podešavanja → Slider); bez uključenih banera sekcije nema
export default function AdBanners({ banners }: { banners: ApiAdBanner[] }) {
  if (!banners.length) return null;

  return (
    <section className="py-8 lg:py-12" style={{ backgroundColor: "#fafafa" }}>
      <Wrapper className={`grid grid-cols-1 gap-4 lg:gap-6 ${banners.length > 1 ? "sm:grid-cols-2" : "max-w-3xl"} ${banners.length > 2 ? "lg:grid-cols-3" : ""}`}>
        {banners.map((banner) => {
          const image = (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={banner.imageUrl} alt={banner.title ?? ""} width={600} height={250} loading="lazy" className="w-full h-auto aspect-[600/250] object-cover" />
          );
          const frame = "block overflow-hidden rounded-2xl border border-zinc-100 bg-white";
          return banner.linkUrl ? (
            <a key={banner.id} href={banner.linkUrl} target="_blank" rel="noopener" aria-label={banner.title ?? "Reklamni baner"} className={`${frame} hover:opacity-95 transition-opacity duration-200`}>
              {image}
            </a>
          ) : (
            <div key={banner.id} className={frame}>{image}</div>
          );
        })}
      </Wrapper>
    </section>
  );
}
