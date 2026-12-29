"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight, Heart, Search, ShoppingCart, User, X } from "lucide-react";
import { CATEGORY_ICONS, TileIcon } from "@/components/icons/CategoryIcons";
import SearchModal from "@/components/ui/SearchModal";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { countProducts } from "@/lib/utils";
import Wrapper from "./Wrapper";

interface NavCategory { label: string; slug: string; icon: string | null; count: number | null }

// „Mesečna akcija“ je crveno dugme desno, a ispod 1024 px stavka u meniju
const sale = { label: "Mesečna akcija", href: "/akcija" };
const links = [
  { label: "Rasprodaja", href: "/rasprodaja" },
  { label: "Kontakt", href: "/kontakt" },
];
const mobileLinks = [sale, ...links, { label: "Naši brendovi", href: "/nasi-brendovi" }, { label: "O nama", href: "/o-nama" }];

const ICON = "relative grid size-10 place-items-center rounded-full transition-colors hover:bg-zinc-100";
const CTA = "inline-flex h-[41px] items-center justify-center gap-2 rounded-full bg-[#e11d1b] px-7 text-sm font-medium text-white transition-colors hover:bg-[#c41816]";
const BAR = "absolute left-0 block h-[1.5px] w-5 bg-current transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]";

/** Ikonica ili slika iz panela (Kategorije); bez nje ugrađena ikonica */
function CategoryThumb({ category, className }: { category: NavCategory; className: string }) {
  const Icon = CATEGORY_ICONS[category.slug] ?? TileIcon;
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-lg bg-zinc-100 text-zinc-800 transition-colors group-hover:text-[#e11d1b] ${className}`}>
      {category.icon ? <Image src={category.icon} alt="" fill sizes="64px" className="object-contain p-1.5" /> : <Icon size="50%" strokeWidth={1.4} />}
    </span>
  );
}

export default function Navbar({ categories }: { categories: NavCategory[] }) {
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const { count } = useCart();
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileProducts, setMobileProducts] = useState(false);
  // Donja ivica zaglavlja: na vrhu strane je iznad njega i tamna traka
  const [bottom, setBottom] = useState(80);

  useEffect(() => setMounted(true), []);

  const closeAll = () => {
    setMenuOpen(false);
    setMobileOpen(false);
  };
  const measure = () => setBottom(headerRef.current?.getBoundingClientRect().bottom ?? 80);

  // Zaglavlje ostaje pri prelasku na drugu stranu, pa se meniji zatvaraju ovde
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    closeAll();
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeAll();
    // Meni jedne širine ne sme da ostane otvoren (i zaključa stranu) kad se pređe na drugu
    const wide = window.matchMedia("(min-width: 80rem)");
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", closeAll);
    return () => {
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", closeAll);
    };
  }, []);

  // Strana ispod otvorenog menija stoji; razmak desno menja nestalu traku za pomeranje, da sadržaj ne skoči.
  // Zaglavlje i tamna traka (klasa over-scrollbar) idu i preko tog razmaka.
  const locked = menuOpen || mobileOpen;
  useEffect(() => {
    if (!locked) return;
    const { style } = document.body;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    style.overflow = "hidden";
    if (scrollbar > 0) {
      style.paddingRight = `${scrollbar}px`;
      style.setProperty("--scrollbar", `${scrollbar}px`);
    }
    return () => {
      style.overflow = "";
      style.paddingRight = "";
      style.removeProperty("--scrollbar");
    };
  }, [locked]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const loggedIn = mounted && user;
  const accountHref = loggedIn ? "/nalog/dashboard" : "/nalog";
  const initials = loggedIn ? `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase() : "";
  const cartCount = mounted ? count : 0;

  return (
    <>
      {/* -mb-20: strane već imaju razmak od 80 px za meni */}
      <header ref={headerRef} className="over-scrollbar sticky top-0 z-50 -mb-20 h-20 border-b border-zinc-200 bg-white text-zinc-950">
        <Wrapper className="relative flex h-full items-center justify-between">
          <button
            type="button"
            onClick={() => { measure(); setMobileOpen(!mobileOpen); }}
            aria-label={mobileOpen ? "Zatvori meni" : "Otvori meni"}
            aria-expanded={mobileOpen}
            className="-ml-2 grid size-10 cursor-pointer place-items-center xl:hidden"
          >
            <span className="relative block size-5">
              <span className={`${BAR} top-[4px] ${mobileOpen ? "translate-y-[5.25px] rotate-45" : ""}`} />
              <span className={`${BAR} top-[9.25px] ${mobileOpen ? "scale-x-0 opacity-0" : ""}`} />
              <span className={`${BAR} top-[14.5px] ${mobileOpen ? "-translate-y-[5.25px] -rotate-45" : ""}`} />
            </span>
          </button>

          <nav aria-label="Glavni meni" className="hidden items-center gap-5 text-[15px] xl:flex 2xl:gap-7 2xl:text-base">
            <button
              type="button"
              onClick={() => { measure(); setMenuOpen(!menuOpen); }}
              aria-expanded={menuOpen}
              className="relative flex h-11 cursor-pointer items-center gap-1.5"
            >
              Proizvodi
              <ChevronDown size={15} strokeWidth={1.6} aria-hidden className={`transition-transform ${menuOpen ? "rotate-180" : ""}`} />
              <span className={`absolute inset-x-0 -bottom-[18px] h-px bg-zinc-950 transition-opacity ${menuOpen ? "opacity-100" : "opacity-0"}`} />
            </button>
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={closeAll} aria-current={isActive(l.href) ? "page" : undefined} className="relative flex h-11 items-center whitespace-nowrap transition-colors hover:text-zinc-500">
                {l.label}
                <span className={`absolute inset-x-0 bottom-1.5 h-0.5 rounded-full bg-[#e11d1b] transition-opacity ${isActive(l.href) ? "opacity-100" : "opacity-0"}`} />
              </Link>
            ))}
          </nav>

          <Link href="/" onClick={closeAll} aria-label="Neša Komerc Keramika, početna" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <Image src="/nesa-komerc-logo.svg" alt="" width={219} height={99} priority className="h-11 w-auto xl:h-13" />
          </Link>

          <div className="flex items-center gap-3 md:gap-6">
            <Link href={sale.href} onClick={closeAll} aria-current={isActive(sale.href) ? "page" : undefined} className={`${CTA} max-lg:hidden`}>{sale.label}</Link>
            <div className="flex items-center md:gap-1">
              <button type="button" onClick={() => { closeAll(); setSearchOpen(true); }} aria-label="Pretraga" className={`${ICON} cursor-pointer`}>
                <Search size={20} strokeWidth={1.6} />
              </button>
              <Link href={accountHref} onClick={closeAll} aria-label={loggedIn ? "Moj nalog" : "Prijava"} className={`${ICON} max-sm:hidden`}>
                {loggedIn ? <span className="grid size-7.5 place-items-center rounded-full bg-zinc-950 text-[11px] font-semibold text-white">{initials}</span> : <User size={20} strokeWidth={1.6} />}
              </Link>
              <Link href={loggedIn ? "/nalog/dashboard?tab=sacuvano" : "/nalog"} onClick={closeAll} aria-label="Sačuvani proizvodi" className={`${ICON} max-sm:hidden`}>
                <Heart size={20} strokeWidth={1.6} />
              </Link>
              <Link href="/korpa" onClick={closeAll} aria-label={`Korpa, ${cartCount} kom`} className={ICON}>
                <ShoppingCart size={20} strokeWidth={1.6} />
                {cartCount > 0 && (
                  <span key={cartCount} className="cart-badge absolute right-0 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#e11d1b] px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </Wrapper>

        {/* Meni sa kategorijama, od 1280 px */}
        {menuOpen && (
          <div className="menu-fade absolute inset-x-0 top-full hidden flex-col border-b border-zinc-200 bg-white xl:flex" style={{ maxHeight: `calc(100dvh - ${bottom}px)` }}>
            <div className="min-h-0 overflow-y-auto overscroll-contain pr-[var(--scrollbar,0px)]">
              <Wrapper className="py-8">
                <ul className="grid grid-cols-4 gap-3 2xl:grid-cols-5">
                  {categories.map((c) => (
                    <li key={c.slug}>
                      <Link
                        href={`/proizvodi/${c.slug}`}
                        onClick={closeAll}
                        aria-current={isActive(`/proizvodi/${c.slug}`) ? "page" : undefined}
                        className="group flex h-21 items-center gap-4 rounded-xl border border-zinc-200 p-2.5 pr-4 transition hover:border-zinc-400 hover:shadow-[0_8px_24px_-16px_rgba(0,0,0,0.35)] aria-[current]:border-[#e11d1b]"
                      >
                        <CategoryThumb category={c} className="size-16" />
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 text-sm font-medium leading-snug">{c.label}</span>
                          {c.count !== null && <span className="mt-0.5 block text-xs text-zinc-500">{countProducts(c.count)}</span>}
                        </span>
                        <ChevronRight size={15} strokeWidth={1.8} aria-hidden className="shrink-0 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-[#e11d1b]" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Wrapper>
            </div>
            <div className="shrink-0 border-t border-zinc-200 bg-zinc-50 pr-[var(--scrollbar,0px)]">
              <Wrapper className="flex h-14 items-center gap-8 text-sm">
                <Link href="/proizvodi" onClick={closeAll} className="group inline-flex items-center gap-1.5 font-medium">
                  Svi proizvodi <ChevronRight size={14} strokeWidth={1.8} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link href="/kontakt#poruka" onClick={closeAll} className="text-zinc-500 transition-colors hover:text-zinc-950">Treba vam savet? Pišite nam</Link>
                <button type="button" onClick={() => setMenuOpen(false)} className="ml-auto inline-flex cursor-pointer items-center gap-2 text-zinc-500 transition-colors hover:text-zinc-950">
                  Zatvori <X size={16} strokeWidth={1.6} aria-hidden />
                </button>
              </Wrapper>
            </div>
          </div>
        )}

        {/* Meni ispod 1280 px: preko celog ekrana, ispod zaglavlja */}
        <nav
          aria-label="Meni"
          inert={!mobileOpen}
          style={{ height: `calc(100dvh - ${bottom}px)` }}
          className={`absolute inset-x-0 top-full overflow-y-auto overscroll-contain bg-white px-4 pb-12 text-base transition-[opacity,transform,visibility] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:px-6 xl:hidden ${mobileOpen ? "" : "invisible -translate-y-4 opacity-0"}`}
        >
          <button type="button" onClick={() => { closeAll(); setSearchOpen(true); }} className="mb-2 mt-4 flex h-12 w-full cursor-pointer items-center gap-3 rounded-full bg-zinc-100 px-5 text-[15px] text-zinc-500">
            <Search size={18} strokeWidth={1.6} aria-hidden /> Pretražite proizvode
          </button>

          <div className="border-b border-zinc-200">
            <button type="button" onClick={() => setMobileProducts(!mobileProducts)} aria-expanded={mobileProducts} className="flex h-14 w-full cursor-pointer items-center justify-between">
              Proizvodi
              <ChevronDown size={16} strokeWidth={1.6} aria-hidden className={`transition-transform duration-200 ${mobileProducts ? "rotate-180" : ""}`} />
            </button>
            {mobileProducts && (
              <div className="menu-rise pb-5">
                {categories.map((c) => (
                  <Link key={c.slug} href={`/proizvodi/${c.slug}`} onClick={closeAll} className="flex min-h-14 items-center gap-3 py-1">
                    <CategoryThumb category={c} className="size-11" />
                    <span className="min-w-0 flex-1 text-[15px] font-medium leading-snug">{c.label}</span>
                    <ChevronRight size={16} strokeWidth={1.6} aria-hidden className="text-zinc-400" />
                  </Link>
                ))}
                <Link href="/proizvodi" onClick={closeAll} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium">
                  Svi proizvodi <ChevronRight size={14} strokeWidth={1.8} aria-hidden />
                </Link>
              </div>
            )}
          </div>

          {mobileLinks.map((l) => (
            <Link key={l.href} href={l.href} onClick={closeAll} aria-current={isActive(l.href) ? "page" : undefined} className={`flex h-14 items-center justify-between border-b border-zinc-200 ${isActive(l.href) ? "font-semibold" : ""}`}>
              {l.label}
              {isActive(l.href) && <span aria-hidden className="size-2 rounded-full bg-[#e11d1b]" />}
            </Link>
          ))}
          <Link href={accountHref} onClick={closeAll} className="flex h-14 items-center gap-3 border-b border-zinc-200">
            <User size={18} strokeWidth={1.6} aria-hidden /> {loggedIn ? "Moj nalog" : "Prijava i novi nalog"}
          </Link>
        </nav>
      </header>

      {/* Zatamnjena strana ispod otvorenog menija */}
      <div aria-hidden onClick={closeAll} className={`fixed inset-0 z-40 bg-black/30 transition-opacity max-xl:hidden ${menuOpen ? "" : "pointer-events-none opacity-0"}`} />

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} categories={categories} />
    </>
  );
}
