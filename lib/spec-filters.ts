import type { ApiAttribute, ApiProductSpec } from "./api";

// Filteri se prave iz informacija artikla (specifications): „Boja: Bela“ u artiklu je filter Boja → Bela.

// Informacije koje kupcu ne znače ništa kao filter
const HIDDEN = new Set(
  [
    "Cena na upit", "Male zalihe", "Konverter", "Jedinica mere", "Jedinice u paketu", "Kategorija dobavljača", "Podkategorija dobavljača",
    "Uvoznik", "Proizvođač", "Brend", "EAN", "Težina", "Ostalo", "Garancija", "Broj lica", "Količina u kutiji (m²)", "U paketu (m²)",
    "Količina na paleti (m²)", "Kvadratura u kutiji", "Broj pločica u kutiji",
  ].map(fold)
);
// Filter se prikazuje kada ga ima bar ovoliko artikala i kada nudi bar dve vrednosti
const MIN_PRODUCTS = 3;
const MIN_VALUES = 2;

type WithSpecs = { id: string; specifications: ApiProductSpec[] };
export type SelectedSpec = { attrName: string; value: string };

// „Boja Stakla “ i „boja stakla“, „800mm“ i „800 mm“ su isto
function fold(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "dj").replace(/\s+/g, "").toLowerCase();
}

// „Bela, Crna“ su dve vrednosti, a „1,5m“ jedna
const splitValue = (value: string) => value.split(/,(?!(?<=\d,)\d)/).map((v) => v.trim()).filter(Boolean);

// Od više načina pisanja uzima najčešći
class Spelling {
  private forms = new Map<string, Map<string, number>>();
  add(text: string, group = "") {
    const id = `${group}\u0000${fold(text)}`;
    const forms = this.forms.get(id) ?? new Map<string, number>();
    forms.set(text, (forms.get(text) ?? 0) + 1);
    this.forms.set(id, forms);
  }
  best(text: string, group = "") {
    const forms = this.forms.get(`${group}\u0000${fold(text)}`);
    return forms ? [...forms].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "sr"))[0][0] : text;
  }
}

/** Kopije artikala u kojima su ostale samo informacije za filtriranje, ujednačeno napisane i razdvojene po vrednostima. */
export function withFilterSpecs<T extends WithSpecs>(products: T[]): T[] {
  const keys = new Spelling();
  const values = new Spelling();
  const parsed = products.map((p) =>
    (p.specifications ?? []).flatMap((s) => {
      const key = s.key?.trim();
      if (!key || !s.value || HIDDEN.has(fold(key))) return [];
      keys.add(key);
      return splitValue(String(s.value)).map((value) => {
        values.add(value, fold(key));
        return { key, value };
      });
    })
  );
  return products.map((p, i) => {
    const unique = new Map<string, ApiProductSpec>();
    for (const s of parsed[i]) {
      const spec = { key: keys.best(s.key), value: values.best(s.value, fold(s.key)) };
      unique.set(`${spec.key}|${spec.value}`, spec);
    }
    return { ...p, specifications: [...unique.values()] };
  });
}

/** Filteri za artikle koji su prošli kroz withFilterSpecs; najzastupljeniji su prvi. */
export function specFilters(products: WithSpecs[]): ApiAttribute[] {
  const groups = new Map<string, { products: Set<string>; values: Set<string> }>();
  for (const p of products) {
    for (const s of p.specifications) {
      const group = groups.get(s.key) ?? { products: new Set<string>(), values: new Set<string>() };
      group.products.add(p.id);
      group.values.add(s.value);
      groups.set(s.key, group);
    }
  }
  return [...groups]
    .filter(([, g]) => g.products.size >= MIN_PRODUCTS && g.values.size >= MIN_VALUES)
    .sort((a, b) => b[1].products.size - a[1].products.size || a[0].localeCompare(b[0], "sr"))
    .map(([name, g]) => ({
      id: name,
      name,
      values: [...g.values].sort((a, b) => a.localeCompare(b, "sr", { numeric: true })).map((value) => ({ id: `${name}::${value}`, value })),
    }));
}

/** Izbor iz adrese: „Boja|Bela,Materijal|Mesing“. Zarez unutar vrednosti („1,5m“) ne razdvaja. */
export function parseSelectedSpecs(param?: string): SelectedSpec[] {
  return (param?.split(/,(?=[^,|]+\|)/) ?? []).flatMap((s) => {
    const idx = s.indexOf("|");
    return idx < 1 ? [] : [{ attrName: s.slice(0, idx), value: s.slice(idx + 1) }];
  });
}

/** Bar jedna izabrana vrednost u svakoj izabranoj grupi. */
export function matchesSpecs(product: WithSpecs, selected: SelectedSpec[]): boolean {
  const names = new Set(selected.map((s) => s.attrName));
  return [...names].every((name) =>
    selected.some((sel) => sel.attrName === name && product.specifications.some((s) => s.key === name && s.value === sel.value))
  );
}
