"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import GeoAutocomplete, { type GeoAddress, type GeoCity } from "@/components/ui/GeoAutocomplete";
import { directoryAvailable, searchPlaces, searchStreets, type GeoPlace, type GeoStreet } from "@/lib/geo";

export interface AddressValue {
  address: string;
  city: string;
  zipCode: string;
}

type Errors = Partial<Record<keyof AddressValue, string>>;

interface Props {
  value: AddressValue;
  onChange: (value: AddressValue) => void;
  errors?: Errors;
}

const LABEL = "text-xs font-semibold uppercase tracking-widest text-zinc-400";

function inputCls(error?: string) {
  return `w-full h-11 px-4 rounded-xl border ${error ? "border-red-300 bg-red-50" : "border-zinc-200 bg-zinc-50"} text-sm text-zinc-800 placeholder:text-zinc-400 outline-none focus:border-red-400 focus:bg-white focus:ring-2 focus:ring-red-100 transition-all disabled:opacity-60 disabled:cursor-not-allowed`;
}

/**
 * Adresa za dostavu. Kad radi adresar kurirske službe: mesto → ulica iz tog mesta → broj, a poštanski
 * broj se upisuje sam, pa kurir adresu prihvata bez provere. Kad adresar ne radi: običan upis.
 */
export default function AddressFields(props: Props) {
  const [mode, setMode] = useState<"loading" | "directory" | "free">("loading");

  useEffect(() => {
    let active = true;
    directoryAvailable().then((ok) => active && setMode(ok ? "directory" : "free"));
    return () => { active = false; };
  }, []);

  if (mode === "loading") {
    return (
      <div className="grid grid-cols-[1fr_104px] gap-4" aria-busy="true" aria-label="Učitavanje">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-[66px] rounded-xl bg-zinc-50 animate-pulse" />)}
      </div>
    );
  }
  return mode === "directory" ? <DirectoryFields {...props} /> : <FreeFields {...props} />;
}

// ── Običan upis ─────────────────────────────────────────────────────────────

function FreeFields({ value, onChange, errors = {} }: Props) {
  const zipId = useId();
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="flex flex-col gap-1.5">
        <label className={LABEL}>Grad</label>
        <GeoAutocomplete
          type="city"
          value={value.city}
          onChange={(city) => onChange({ ...value, city })}
          onSelect={(c: GeoCity) => onChange({ ...value, city: c.name, zipCode: c.postcode ?? value.zipCode })}
          placeholder="Beograd"
          error={errors.city}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={zipId} className={LABEL}>Poštanski broj</label>
        <input id={zipId} type="text" inputMode="numeric" value={value.zipCode} placeholder="11000"
          onChange={(e) => onChange({ ...value, zipCode: e.target.value })} className={inputCls(errors.zipCode)} />
        {errors.zipCode && <p className="text-xs text-red-500">{errors.zipCode}</p>}
      </div>
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <label className={LABEL}>Ulica i broj</label>
        <GeoAutocomplete
          type="address"
          value={value.address}
          onChange={(address) => onChange({ ...value, address })}
          onSelect={(a: GeoAddress) => {
            const street = [a.road, a.houseNumber].filter(Boolean).join(" ");
            onChange({ ...value, address: street || a.displayName, zipCode: a.postcode ?? value.zipCode });
          }}
          cityFilter={value.city}
          placeholder="Vojvode Putnika 22"
          error={errors.address}
        />
      </div>
    </div>
  );
}

// ── Adresar kurira ──────────────────────────────────────────────────────────

interface State {
  placeText: string;
  place: GeoPlace | null;
  streetText: string;
  street: GeoStreet | null;
  number: string;
  zip: string;
}

const cityName = (p: GeoPlace) => (p.type === "grad" ? p.name.replace(/ (?:—|-) .*$/, "") : p.name);

const plain = (s: string) =>
  s.trim().toLowerCase().replace(/đ/g, "dj").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function toValue(s: State): AddressValue {
  return {
    city: s.place ? cityName(s.place) : s.placeText.trim(),
    address: [s.streetText.trim(), s.number.trim()].filter(Boolean).join(" "),
    zipCode: s.zip,
  };
}

// „Knjaževačka 93/2“ → „Knjaževačka“ i „93/2“; „Glavna bb“ → „Glavna“ i „bb“
function fromValue(v: AddressValue): State {
  const m = v.address.trim().match(/^(.*?)[\s,]+(\d+\S*|bb)$/i);
  return {
    placeText: v.city, place: null,
    streetText: m ? m[1].trim() : v.address.trim(), street: null,
    number: m ? m[2] : "", zip: v.zipCode,
  };
}

function DirectoryFields({ value, onChange, errors = {} }: Props) {
  const [s, setS] = useState<State>(() => fromValue(value));
  const [savedCity, setSavedCity] = useState(value.city.trim());
  const streetRef = useRef<HTMLInputElement>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const numberId = useId();
  const zipId = useId();

  // Adresa stigla spolja (sačuvana adresa kupca)
  const [last, setLast] = useState(value);
  if (value.city !== last.city || value.address !== last.address || value.zipCode !== last.zipCode) {
    setLast(value);
    setS(fromValue(value));
    setSavedCity(value.city.trim());
  }

  const update = (patch: Partial<State>) => {
    const next = { ...s, ...patch };
    const out = toValue(next);
    setS(next);
    setLast(out);
    onChange(out);
  };

  const placeQ = s.placeText.trim();
  const places = useSuggestions<GeoPlace>(
    !s.place && placeQ.length >= 2 ? `m|${placeQ}` : null,
    (signal) => searchPlaces(placeQ, signal),
  );
  const { place } = s;
  const streetQ = s.streetText.trim();
  const streets = useSuggestions<GeoStreet>(
    place && !s.street && (place.type === "mesto" || streetQ.length >= 2) ? `u|${place.type}|${place.id ?? place.city}|${streetQ}` : null,
    (signal) => searchStreets(place!, streetQ, signal),
  );

  // Mesto kog nema u spisku i već sačuvana adresa prihvataju se kako su upisani
  const unlisted = !place && places.done && places.items.length === 0;
  const saved = !place && !!savedCity && placeQ === savedCity;
  const unlocked = !!place || unlisted || saved;
  const autoZip = !!s.street || !!place?.zipCode;

  const choosePlace = (p: GeoPlace, focus = true) => {
    update({ place: p, placeText: p.name, zip: p.zipCode ?? "", street: null, streetText: "", number: "" });
    if (focus) setTimeout(() => streetRef.current?.focus(), 0);
  };

  const chooseStreet = (u: GeoStreet) => {
    const patch: Partial<State> = { street: u, streetText: u.shipping.street, zip: u.shipping.zipCode };
    // Izbor ulice određuje i tačan deo grada (Niš → Niš-Pantelej)
    if (place?.type === "grad") {
      patch.place = { type: "mesto", id: u.placeId, city: null, name: u.shipping.city, zipCode: u.shipping.zipCode, municipality: null };
      patch.placeText = u.shipping.city;
    }
    update(patch);
    setTimeout(() => numberRef.current?.focus(), 0);
  };

  // Upisan pun naziv bez klika na predlog: uzmi ga sam ako je jednoznačan
  const typed = useRef(placeQ);
  useEffect(() => { typed.current = place ? "" : placeQ; });
  const settlePlace = async () => {
    if (place || saved || placeQ.length < 2) return;
    const items = places.done ? places.items : await searchPlaces(placeQ).catch(() => []);
    if (typed.current !== placeQ) return; // u međuvremenu izabrano ili promenjeno
    const same = items.filter((p) => plain(cityName(p)) === plain(placeQ));
    const pick = same.find((p) => p.type === "grad") ?? (same.length === 1 ? same[0] : null);
    if (pick) choosePlace(pick, false);
  };

  const placeHint = unlisted
    ? places.failed ? "Spisak mesta trenutno ne radi, upišite mesto." : "Nema ga u spisku kurira, proverite naziv."
    : place || saved ? undefined : "Upišite mesto i izaberite ga iz spiska.";
  const streetHint = !unlocked || s.street ? undefined
    : place && streets.done && !streets.failed && streets.items.length === 0
      ? streetQ ? "Nema takve ulice u ovom mestu, proverite naziv." : "Kurir nema spisak ulica za ovo mesto, upišite ulicu."
      : place?.type === "grad" ? "Upišite ulicu i izaberite je iz spiska." : undefined;

  return (
    <div className="grid grid-cols-[1fr_104px] gap-4">
      <Suggest
        label="Mesto" value={s.placeText} items={places.items} loading={places.loading}
        placeholder="Kruševac" autoComplete="address-level2" error={errors.city} hint={placeHint}
        onChange={(v) => update(place ? { placeText: v, place: null, street: null, streetText: "", zip: "" } : { placeText: v })}
        onBlur={settlePlace}
        onSelect={choosePlace}
        itemKey={(p) => `${p.type}-${p.id ?? p.city}`}
        render={(p) => [p.name, p.type === "grad" ? "" : [p.zipCode, p.municipality && p.municipality !== p.name ? `opština ${p.municipality}` : ""].filter(Boolean).join(", ")]}
      />
      <div className="flex flex-col gap-1.5 min-w-0">
        <label htmlFor={zipId} className={`${LABEL} truncate`} title="Poštanski broj">Pošt. broj</label>
        <input id={zipId} type="text" inputMode="numeric" maxLength={5} autoComplete="postal-code" placeholder="37000"
          value={s.zip} readOnly={autoZip} tabIndex={autoZip ? -1 : undefined}
          onChange={(e) => update({ zip: e.target.value.replace(/\D/g, "") })} className={inputCls(errors.zipCode)} />
        {errors.zipCode && <p className="text-xs text-red-500">{errors.zipCode}</p>}
      </div>
      <Suggest
        label="Ulica" value={s.streetText} items={streets.items} loading={streets.loading} inputRef={streetRef}
        placeholder={unlocked ? "Vojvode Putnika" : "Prvo izaberite mesto"} disabled={!unlocked}
        autoComplete="address-line1" error={errors.address} hint={streetHint}
        onChange={(v) => update(s.street ? { streetText: v, street: null, zip: place?.zipCode ?? s.zip } : { streetText: v })}
        onSelect={chooseStreet}
        itemKey={(u) => `${u.placeId}-${u.id}`}
        render={(u) => [u.shipping.street, [place?.type === "grad" ? u.shipping.city : "", u.oldName ? `ranije ${u.oldName}` : ""].filter(Boolean).join(", ")]}
      />
      <div className="flex flex-col gap-1.5 min-w-0">
        <label htmlFor={numberId} className={LABEL}>Broj</label>
        <input id={numberId} ref={numberRef} type="text" maxLength={12} autoComplete="off" placeholder="22"
          value={s.number} disabled={!unlocked} onChange={(e) => update({ number: e.target.value })} className={inputCls(errors.address)} />
      </div>
    </div>
  );
}

/** Predlozi posle kratke pauze u kucanju; `key: null` = ne traži */
function useSuggestions<T>(key: string | null, load: (signal: AbortSignal) => Promise<T[]>) {
  const [result, setResult] = useState<{ key: string; items: T[]; failed: boolean } | null>(null);
  const loadRef = useRef(load);
  useEffect(() => { loadRef.current = load; });

  useEffect(() => {
    if (!key) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      loadRef.current(ctrl.signal).then(
        (items) => setResult({ key, items, failed: false }),
        () => { if (!ctrl.signal.aborted) setResult({ key, items: [], failed: true }); },
      );
    }, 250);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [key]);

  const done = !!key && result?.key === key;
  return { items: done ? result!.items : [], failed: done && result!.failed, done, loading: !!key && !done };
}

/** Polje sa spiskom predloga (strelice, Enter, Escape) */
function Suggest<T>({ label, value, items, loading, error, hint, inputRef, onChange, onBlur, onSelect, itemKey, render, ...input }: {
  label: string;
  value: string;
  items: T[];
  loading: boolean;
  error?: string;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
  autoComplete?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  onChange: (value: string) => void;
  onBlur?: () => void;
  onSelect: (item: T) => void;
  itemKey: (item: T) => string;
  render: (item: T) => [string, string];
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const visible = open && items.length > 0;

  const pick = (item: T) => {
    setOpen(false);
    setActive(-1);
    onSelect(item);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!visible) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(items.length - 1, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); pick(items[Math.max(0, active)]); }
    else if (e.key === "Escape") setOpen(false);
  };

  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      <label htmlFor={id} className={LABEL}>{label}</label>
      <div className="relative">
        <input
          {...input}
          id={id} ref={inputRef} type="text" value={value} className={`${inputCls(error)} pr-9`}
          role="combobox" aria-autocomplete="list" aria-expanded={visible} aria-controls={`${id}-list`}
          aria-activedescendant={visible && active >= 0 ? `${id}-${active}` : undefined}
          onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onBlur={() => { setOpen(false); onBlur?.(); }}
          onKeyDown={onKeyDown}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400">
          {loading ? <Loader2 size={14} className="animate-spin" /> : <MapPin size={14} strokeWidth={1.8} />}
        </span>
        {visible && (
          <ul id={`${id}-list`} role="listbox" onMouseDown={(e) => e.preventDefault()}
            className="absolute z-50 top-full left-0 mt-1 min-w-full w-max max-w-[calc(100vw-5rem)] sm:max-w-md max-h-64 overflow-y-auto bg-white rounded-xl border border-zinc-200 shadow-lg py-1">
            {items.map((item, i) => {
              const [title, sub] = render(item);
              return (
                <li key={itemKey(item)} id={`${id}-${i}`} role="option" aria-selected={i === active}
                  ref={i === active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                  onClick={() => pick(item)}
                  className={`px-4 py-2 cursor-pointer hover:bg-zinc-50 ${i === active ? "bg-zinc-100" : ""}`}>
                  <span className="block text-sm text-zinc-800">{title}</span>
                  {sub && <span className="block text-xs text-zinc-400">{sub}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {error ? <p className="text-xs text-red-500">{error}</p> : hint && <p className="text-xs text-zinc-400">{hint}</p>}
    </div>
  );
}
