// Adresar kurirske službe (backend /geo/places i /geo/streets). Client-safe.

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

/** `city` = svi delovi grada zajedno („Niš - svi delovi grada“); ulice se tada traže po gradu, inače po mestu */
export interface GeoPlace {
  type: "mesto" | "grad";
  id: number | null;
  city: string | null;
  name: string;
  zipCode: string | null;
  municipality: string | null;
}

export interface GeoStreet {
  id: number;
  name: string;
  oldName: string | null;
  placeId: number;
  shipping: { street: string; city: string; zipCode: string };
}

async function get<T>(path: string, params: Record<string, string>, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}?${new URLSearchParams(params)}`, { signal });
  if (!res.ok) throw new Error(`Adresar: ${res.status}`);
  return (await res.json()).data;
}

export function searchPlaces(q: string, signal?: AbortSignal) {
  return get<GeoPlace[]>("/geo/places", { q, limit: "12" }, signal);
}

export function searchStreets(place: GeoPlace, q: string, signal?: AbortSignal) {
  const where: Record<string, string> = place.type === "grad" ? { city: place.city ?? "" } : { placeId: String(place.id) };
  return get<GeoStreet[]>("/geo/streets", { ...where, q, limit: "30" }, signal);
}

let directory: Promise<boolean> | null = null;

/** Da li adresar radi. Ako ne radi (ili kurir još nije podešen), adresa se upisuje kao i pre. */
export function directoryAvailable(): Promise<boolean> {
  directory ??= searchPlaces("beograd", AbortSignal.timeout(4000)).then(
    (list) => Array.isArray(list) && list.length > 0,
    () => {
      directory = null; // sledeći put probaj ponovo
      return false;
    },
  );
  return directory;
}
