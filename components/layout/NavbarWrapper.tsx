import { getCategoryCounts, getCategoryTree, getFooterSettings, getFreeShippingAbove, getWorkingHours } from "@/lib/api";
import { fixImageUrl } from "@/lib/utils";
import Navbar from "./Navbar";
import TopBar from "./TopBar";

export default async function NavbarWrapper() {
  // Presudne su samo kategorije: kad neki drugi podatak ne stigne, prikazuje se bez njega
  const [{ data: categories }, counts, phone, week, freeAbove] = await Promise.all([
    getCategoryTree(),
    getCategoryCounts(),
    getFooterSettings().then((r) => r.data?.phone ?? "", () => ""),
    getWorkingHours().then((r) => r.data, () => []),
    getFreeShippingAbove().catch(() => null),
  ]);

  // Prazna kategorija ne ide u meni; dok broj nije poznat, prikazuje se
  const navCategories = categories.filter((cat) => counts[cat.slug] !== 0).map((cat) => ({
    label: cat.name,
    slug: cat.slug,
    icon: cat.icon && fixImageUrl(cat.icon),
    count: counts[cat.slug] ?? null,
  }));

  return (
    <>
      <TopBar phone={phone} week={week} freeAbove={freeAbove} />
      <Navbar categories={navCategories} />
    </>
  );
}

/** Drži mesto dok meni ne stigne, da strana ne poskoči */
export function NavbarFallback() {
  return (
    <>
      <div className="h-11 bg-[#18191b]" />
      <div className="relative z-50 -mb-20 h-20 border-b border-zinc-200 bg-white" />
    </>
  );
}
