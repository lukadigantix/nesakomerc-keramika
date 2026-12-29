"use client";

import { fixImageUrl } from "@/lib/utils";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X, ArrowRight, Loader2 } from "lucide-react";

interface SearchProduct {
  id: string;
  slug: string;
  name: string;
  price: string;
  image: string | null;
  category: string;
  categorySlug: string;
}

interface SearchCategory {
  label: string;
  slug: string;
}

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  categories?: SearchCategory[];
}

const suggestions = [
  "Slavine i baterije",
  "Tuš kabine",
  "LED ogledala",
  "Sanitarije",
  "Keramičke pločice",
  "Peškir vertikale",
];

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// Popularne pretrage broje samo završene pretrage; keepalive jer se strana odmah menja
function logSearch(q: string) {
  const term = q.trim();
  if (term.length < 2) return;
  fetch(`${BASE_URL}/search/log`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ q: term }),
    keepalive: true,
  }).catch(() => {});
}

export default function SearchModal({ open, onClose, categories = [] }: SearchModalProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [popular, setPopular] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback((q: string) => {
    if (q.trim().length < 2) { setResults([]); return; }
    setLoading(true);
    fetch(`${BASE_URL}/search?q=${encodeURIComponent(q)}`)
      .then((r) => r.json())
      .then((data) => {
        const items: SearchProduct[] = (data.data?.products ?? []).map((p: { id: string; slug: string; name: string; price: string; images?: string[]; category?: { name: string; slug: string } }) => ({
          id: p.id,
          slug: p.slug,
          name: p.name,
          price: p.price,
          image: p.images?.[0] ? fixImageUrl(p.images[0]) : null,
          category: p.category?.name ?? "",
          categorySlug: p.category?.slug ?? "",
        }));
        setResults(items);
      })
      .catch(() => setResults([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(query), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, search]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      document.body.style.overflow = "hidden";
      fetch(`${BASE_URL}/search/popular`)
        .then((r) => r.json())
        .then((data) => { if (Array.isArray(data.data)) setPopular(data.data); })
        .catch(() => {});
    } else {
      document.body.style.overflow = "";
      setQuery("");
      setResults([]);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Enter (ili „Traži“ na telefonu) otvara stranu sa svim rezultatima
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 2) return;
    logSearch(q);
    inputRef.current?.blur();
    onClose();
    router.push(`/proizvodi?q=${encodeURIComponent(q)}`);
  }

  function formatPrice(price: string) {
    const n = Math.round(parseFloat(price));
    return n.toLocaleString("sr-RS") + " RSD";
  }

  return (
    <div
      className={`fixed inset-0 z-90 bg-black/60 backdrop-blur-sm flex flex-col items-center pt-32 px-4 transition-all duration-200 ${
        open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-2xl transition-all duration-200 ${open ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-3"}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input */}
        <form role="search" onSubmit={submit} className="relative flex items-center bg-white rounded-2xl shadow-2xl overflow-hidden">
          {loading
            ? <Loader2 size={20} strokeWidth={1.5} className="absolute left-5 text-zinc-400 shrink-0 animate-spin" />
            : <Search size={20} strokeWidth={1.5} className="absolute left-5 text-zinc-400 shrink-0" />
          }
          <input
            ref={inputRef}
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Pretražite proizvode"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pretražite proizvode..."
            className="w-full h-16 pl-14 pr-14 text-base text-zinc-950 placeholder:text-zinc-400 focus:outline-none bg-transparent"
          />
          {query ? (
            <button
              type="button"
              aria-label="Obriši pretragu"
              onClick={() => { setQuery(""); setResults([]); }}
              className="absolute right-4 flex items-center justify-center w-8 h-8 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors duration-150"
            >
              <X size={16} />
            </button>
          ) : (
            <span className="absolute right-5 text-xs text-zinc-300 font-medium tracking-widest">ESC</span>
          )}
        </form>

        {/* Results / suggestions */}
        <div className="mt-2 bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[min(480px,60vh)] flex flex-col">
          {query.trim().length > 1 ? (
            results.length > 0 ? (
              <>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400 px-5 pt-4 pb-2 shrink-0">Rezultati</p>
                <ul className="overflow-y-auto">
                  {results.slice(0, 7).map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/proizvodi/${p.categorySlug}/${p.slug}`}
                        onClick={() => { logSearch(query); onClose(); }}
                        className="flex items-center justify-between px-5 py-3.5 hover:bg-zinc-50 transition-colors duration-100 group"
                      >
                        <div>
                          <p className="text-sm font-medium text-zinc-950">{p.name}</p>
                          <p className="text-xs text-zinc-400 mt-0.5">{p.category}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold text-zinc-950">{formatPrice(p.price)}</span>
                          <ArrowRight size={14} className="text-zinc-300 group-hover:text-zinc-950 transition-colors duration-150" />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/proizvodi?q=${encodeURIComponent(query.trim())}`}
                  onClick={() => { logSearch(query); onClose(); }}
                  className="flex items-center justify-center gap-2 py-4 text-sm font-medium text-zinc-500 hover:text-zinc-950 border-t border-zinc-100 transition-colors duration-150"
                >
                  Svi rezultati za „{query}"
                  <ArrowRight size={14} />
                </Link>
              </>
            ) : !loading ? (
              <div className="px-5 py-8 text-center">
                <p className="text-sm text-zinc-400">Nema rezultata za „{query}"</p>
              </div>
            ) : (
              <div className="px-5 py-8 text-center">
                <p className="text-sm text-zinc-400">Pretraga...</p>
              </div>
            )
          ) : (
            <>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400 px-5 pt-4 pb-2">Popularne pretrage</p>
              <ul className="pb-2">
                {(popular.length > 0 ? popular : suggestions).map((s) => (
                  <li key={s}>
                    <button
                      onClick={() => setQuery(s)}
                      className="flex items-center gap-3 w-full px-5 py-3 hover:bg-zinc-50 transition-colors duration-100 text-left group"
                    >
                      <Search size={14} strokeWidth={1.5} className="text-zinc-300 shrink-0" />
                      <span className="text-sm text-zinc-600 group-hover:text-zinc-950 transition-colors duration-100">{s}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {categories.length > 0 && (
                <div className="border-t border-zinc-100 px-5 py-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400 mb-3">Kategorije</p>
                  <div className="flex flex-wrap gap-2">
                    {categories.slice(0, 6).map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/proizvodi/${cat.slug}`}
                        onClick={onClose}
                        className="px-3 py-1.5 rounded-full border border-zinc-200 text-xs text-zinc-600 hover:border-[#e11d1b] hover:text-[#e11d1b] transition-all duration-150"
                      >
                        {cat.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
