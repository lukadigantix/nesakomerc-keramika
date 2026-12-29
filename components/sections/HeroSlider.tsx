"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Wrapper from "@/components/layout/Wrapper";
import type { ApiSlide } from "@/lib/api";
import { slideButton, slideLink, slideLook } from "@/lib/slide";
import { slideFontStyle } from "@/lib/slide-fonts";
import { formatPrice } from "@/lib/utils";

const INTERVAL = 6000;
const BUTTON = "inline-flex items-center gap-2 px-6 py-2.5 sm:px-8 sm:py-3 rounded-full border transition duration-200";
const ARROW = "hidden sm:grid size-10 place-items-center rounded-full border border-white/40 bg-black/20 text-white cursor-pointer transition-colors hover:border-white hover:bg-black/40";

export default function HeroSlider({ slides }: { slides: ApiSlide[] }) {
  const [current, setCurrent] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [paused, setPaused] = useState(false);

  const goTo = useCallback(
    (index: number) => {
      if (animating || index === current) return;
      setCurrent(index);
      setAnimating(true);
      setTimeout(() => setAnimating(false), 1000);
    },
    [animating, current],
  );

  const step = useCallback((by: number) => goTo((current + by + slides.length) % slides.length), [current, goTo, slides.length]);

  // Dok je miš na slajdu ili je dugme u fokusu, slajdovi stoje
  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = setInterval(() => step(1), INTERVAL);
    return () => clearInterval(timer);
  }, [step, paused, slides.length]);

  if (!slides.length) return null;

  const activeSlide = slides[current];
  const { hasText, light } = slideLook(activeSlide);
  const link = slideLink(activeSlide.buttonUrl);
  const secondary = activeSlide.secondaryButtonText ? slideLink(activeSlide.secondaryButtonUrl) : null;
  const product = activeSlide.product;
  const newTab = (l: typeof link) => (l?.external ? { target: "_blank", rel: "noopener noreferrer" } : {});
  // Kartica i tekst na telefonu stoje jedno iznad drugog
  const mobileCard = slides.some((s) => s.product && !s.hideProductOnMobile);
  const named = slides.some((s) => s.label);

  return (
    <section
      className={`relative mt-20 h-[80vh] w-full overflow-hidden ${mobileCard ? "max-lg:min-h-170" : ""}`}
      aria-roledescription="carousel"
      aria-label="Izdvojeno"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={(e) => setPaused(e.target.matches(":focus-visible"))}
      onBlur={() => setPaused(false)}
    >
      {/* Slike */}
      {slides.map((slide, i) => {
        const isActive = i === current;
        const look = slideLook(slide);

        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className="absolute inset-0 transition-opacity duration-1000"
            style={{ opacity: isActive ? 1 : 0, zIndex: isActive ? 2 : 0 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.imageUrl}
              alt={slide.imageAlt ?? ""}
              fetchPriority={i === 0 ? "high" : "auto"}
              className="absolute inset-0 size-full object-cover"
              style={{ objectPosition: slide.imagePosition || "center" }}
            />
            {look.hasText && <div className="absolute inset-0" style={{ background: look.fade, opacity: look.fadeOpacity }} />}
          </div>
        );
      })}

      {/* Link bez teksta dugmeta: cela slika je link */}
      {link && !activeSlide.buttonText && (
        <Link href={link.href} {...newTab(link)} aria-label={activeSlide.title || activeSlide.imageAlt || "Otvorite ponudu"} className="absolute inset-0 z-10" />
      )}

      {/* Istaknuti artikal gore desno */}
      {product && (
        <Wrapper className={`absolute inset-x-0 top-6 lg:top-10 z-20 justify-end pointer-events-none ${activeSlide.hideProductOnMobile ? "hidden sm:flex" : "flex"}`}>
          <Link
            href={`/proizvodi/${product.categorySlug}/${product.slug}`}
            className="group w-37.5 lg:w-60 overflow-hidden rounded-2xl bg-white text-zinc-950 shadow-xl pointer-events-auto"
          >
            {product.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.image} alt="" className="w-full aspect-4/3 object-contain p-3 transition-transform duration-500 group-hover:scale-105" />
            )}
            <span className="block border-t border-zinc-100 px-3 pt-2 pb-3 lg:px-4 lg:pt-3 lg:pb-4">
              <span className="line-clamp-2 text-xs lg:text-sm font-semibold leading-snug">{product.name}</span>
              <span className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
                <span className={`text-sm lg:text-lg font-semibold ${product.oldPrice ? "text-[#e11d1b]" : ""}`}>{formatPrice(product.price)}</span>
                {product.oldPrice && <span className="text-[11px] lg:text-xs text-zinc-500 line-through">{formatPrice(product.oldPrice)}</span>}
              </span>
              <span className="mt-2 hidden lg:flex items-center gap-1 text-[13px] font-semibold">
                Pogledajte <ArrowRight size={14} aria-hidden />
              </span>
            </span>
          </Link>
        </Wrapper>
      )}

      {/* Sadržaj; baner bez teksta ima dugmad dole, da ne prekriju sliku */}
      <Wrapper
        className={`absolute inset-x-0 z-20 pointer-events-none ${
          hasText ? `inset-y-0 flex flex-col justify-center py-16 ${product ? (activeSlide.hideProductOnMobile ? "sm:max-lg:justify-end sm:max-lg:pb-24" : "max-lg:justify-end max-lg:pb-24") : ""}` : "bottom-24"
        }`}
      >
        <div className={`max-w-xl flex flex-col gap-4 ${light ? "text-[#111111]" : "text-white"}`}>
          {(activeSlide.logoUrl || activeSlide.badgeText) && (
            <div className="flex items-center gap-3">
              {activeSlide.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={activeSlide.logoUrl} alt="" className="h-9 sm:h-12 w-auto max-w-[220px] object-contain object-left" />
              )}
              {activeSlide.badgeText && (
                <span className={`px-3 py-1 rounded-full border text-[11px] font-semibold uppercase tracking-wide ${light ? "bg-black/5 border-black/20" : "bg-white/15 border-white/30"}`}>
                  {activeSlide.badgeText}
                </span>
              )}
            </div>
          )}
          {activeSlide.kicker && (
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider opacity-80" style={slideFontStyle(activeSlide.kickerFont)}>
              {activeSlide.kicker}
            </p>
          )}
          {activeSlide.title && (
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight wrap-break-word" style={slideFontStyle(activeSlide.titleFont)}>
              {activeSlide.title}
            </h1>
          )}
          {activeSlide.subtitle && (
            <p className="text-sm sm:text-lg opacity-90 whitespace-pre-line" style={slideFontStyle(activeSlide.subtitleFont)}>
              {activeSlide.subtitle}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm font-semibold *:pointer-events-auto">
            {activeSlide.buttonText && link && (
              <Link href={link.href} {...newTab(link)} className={`${BUTTON} border-transparent hover:opacity-90`} style={slideButton(activeSlide)}>
                {activeSlide.buttonText}
                <ArrowRight size={16} aria-hidden />
              </Link>
            )}
            {/* Bez drugog dugmeta slajd sa tekstom ima „Kontaktirajte nas“; preko gotovog banera ono ne ide */}
            {(secondary || hasText) && (
              <Link
                href={secondary?.href ?? "/kontakt"}
                {...newTab(secondary)}
                className={`${BUTTON} border-current hover:bg-[#e11d1b] hover:border-[#e11d1b] hover:text-white`}
              >
                {secondary ? activeSlide.secondaryButtonText : "Kontaktirajte nas"}
              </Link>
            )}
          </div>
        </div>
      </Wrapper>

      {/* Navigacija: tačkice, ili nazivi slajdova na širokom ekranu kad su upisani u panelu */}
      {slides.length > 1 && (
        <Wrapper className="absolute inset-x-0 bottom-8 z-20 flex h-10 items-center justify-center pointer-events-none *:pointer-events-auto">
          <div className={`flex gap-2 ${named ? "xl:hidden" : ""}`}>
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                onClick={() => goTo(i)}
                aria-label={slide.label || `Slajd ${i + 1}`}
                aria-current={i === current}
                className={`h-1.5 rounded-full transition-all duration-500 cursor-pointer ${i === current ? "w-8 bg-white" : "w-4 bg-white/40 hover:bg-white/70"}`}
              />
            ))}
          </div>
          <div className="absolute right-4 sm:right-6 lg:right-8 flex items-center gap-2">
            {named && (
              <nav aria-label="Slajdovi" className="hidden xl:flex items-center gap-6 mr-4 rounded-full bg-black/30 px-5">
                {slides.map((slide, i) => (
                  <button
                    key={slide.id}
                    onClick={() => goTo(i)}
                    aria-current={i === current}
                    className={`h-10 max-w-45 truncate border-y border-transparent text-[13px] font-medium cursor-pointer transition-colors ${i === current ? "text-white border-b-white" : "text-white/70 hover:text-white"}`}
                  >
                    {slide.label || slide.title || `Slajd ${i + 1}`}
                  </button>
                ))}
              </nav>
            )}
            <button onClick={() => step(-1)} aria-label="Prethodni slajd" className={ARROW}><ChevronLeft size={18} aria-hidden /></button>
            <button onClick={() => step(1)} aria-label="Sledeći slajd" className={ARROW}><ChevronRight size={18} aria-hidden /></button>
          </div>
        </Wrapper>
      )}
    </section>
  );
}
