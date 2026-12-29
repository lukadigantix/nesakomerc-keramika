"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, PackageCheck, Check, MessageCircle } from "lucide-react";
import { useCart } from "@/lib/cart";
import { contactHref } from "@/lib/site-contact";
import WishlistButton from "@/components/ui/WishlistButton";
import { StickerImages, StickerPills } from "@/components/ui/StickerBadges";
import type { ApiBadge } from "@/lib/api";

interface CardProduct {
  id: string;
  name: string;
  category: string;
  price: string;
  originalPrice?: string;
  image: string;
  sku?: string;
}

interface Props {
  product: CardProduct;
  href: string;
  badge?: string | null;
  badges?: ApiBadge[];
  stock?: number;
  inStock?: boolean;
  contactOnly?: boolean;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
}

export default function ProductCard({ product, href, badge, badges, stock, inStock, contactOnly, className, onClick }: Props) {
  const { addItem } = useCart();
  const router = useRouter();
  const [added, setAdded] = useState(false);
  const canOrder = !contactOnly && (inStock !== undefined ? inStock : (stock === undefined || stock > 0));
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`group flex flex-col rounded-2xl border hover:border-zinc-200 hover:shadow-md transition-all duration-300 isolate bg-white${className ? ` ${className}` : ""}`}
      style={{ borderColor: "#e6e6e6" }}
    >
      {/* Image */}
      <div className="relative w-full h-78 max-sm:h-auto max-sm:aspect-square bg-white [clip-path:inset(0_0_0_0_round_1rem_1rem_0_0)]">
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 639px) 50vw, (max-width: 1329px) 33vw, 25vw"
          className="object-contain p-3 will-change-transform group-hover:scale-105 transition-transform duration-500"
        />
        {/* Badge */}
        <div className={`absolute top-3 left-3 right-20 z-10 flex flex-col items-start gap-1.5 max-sm:top-2 max-sm:left-2 max-sm:gap-1 max-sm:[&_span]:px-2 max-sm:[&_span]:py-0.5 max-sm:[&_span]:text-[10px] ${badges?.some((b) => b.badgeUrl) ? "max-sm:right-13" : "max-sm:right-2"}`}>
          {badge && (
            <span
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide text-white"
              style={{ backgroundColor: "#e11d1b" }}
            >
              {badge}
            </span>
          )}
          <StickerPills badges={badges} hasDiscount={!!badge} />
        </div>
        <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5 max-sm:top-2 max-sm:right-2 max-sm:[&_img]:size-10">
          <StickerImages badges={badges} />
        </div>
        {/* Favorite button */}
        <WishlistButton productId={product.id} />
      </div>

      {/* Info */}
      <div className="flex flex-col flex-1 gap-1.5 p-5 max-sm:p-3">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-400 max-sm:text-[10px] max-sm:line-clamp-1">
          {product.category}
        </span>
        <h3 className="text-base font-semibold text-zinc-950 leading-snug group-hover:text-zinc-700 transition-colors duration-150 line-clamp-2 min-h-11 max-sm:text-[13px] max-sm:line-clamp-3 max-sm:min-h-0">
          {product.name}
        </h3>
        <div className="mt-auto pt-4 max-sm:pt-2">
          <div className="flex items-center gap-1.5 mb-3 max-sm:mb-1.5">
            {canOrder ? (
              <><PackageCheck size={13} className="text-emerald-500" strokeWidth={2} />
              <span className="text-xs font-medium text-emerald-600">Na lageru{stock != null && stock > 0 ? ` · ${stock} kom` : ""}</span></>
            ) : (
              <><PackageCheck size={13} className="text-zinc-300" strokeWidth={2} />
              <span className="text-xs font-medium text-zinc-400">{contactOnly ? "Dostupno na upit" : "Nije dostupno"}</span></>
            )}
          </div>
          {product.originalPrice ? (
            <div className="flex items-baseline gap-2 flex-wrap max-sm:gap-x-1.5 max-sm:gap-y-0">
              <p className="text-xl max-sm:text-base font-semibold" style={{ color: "#e11d1b" }}>{product.price}</p>
              <p className="text-sm max-sm:text-xs text-zinc-400 line-through">{product.originalPrice}</p>
            </div>
          ) : (
            <p className="text-xl max-sm:text-base font-semibold text-zinc-950">{product.price}</p>
          )}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!canOrder) {
                router.push(contactHref(product.name, product.sku));
                return;
              }
              addItem({
                id: product.id,
                name: product.name,
                category: product.category,
                price: product.price,
                image: product.image,
                sku: product.sku,
              });
              setAdded(true);
              setTimeout(() => setAdded(false), 1800);
            }}
            className="mt-4 max-sm:mt-3 flex items-center justify-center gap-2 max-sm:gap-1.5 w-full py-2.5 rounded-xl text-white text-sm max-sm:text-xs whitespace-nowrap font-medium transition-colors duration-150 cursor-pointer"
            style={{ backgroundColor: added ? "#16a34a" : !canOrder ? "#18181b" : "#e11d1b" }}
            onMouseEnter={(e) => { if (!added && canOrder) (e.currentTarget as HTMLElement).style.backgroundColor = "#bf1917"; }}
            onMouseLeave={(e) => { if (!added && canOrder) (e.currentTarget as HTMLElement).style.backgroundColor = "#e11d1b"; }}
          >
            {added ? (
              <><Check size={15} strokeWidth={2.5} /> Dodato!</>
            ) : !canOrder ? (
              <><MessageCircle size={15} strokeWidth={2} className="max-[359px]:hidden" /> Kontaktirajte nas</>
            ) : (
              <><ShoppingCart size={15} strokeWidth={2} /> Dodaj u korpu</>
            )}
          </button>
        </div>
      </div>
    </Link>
  );
}
