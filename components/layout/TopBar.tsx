import Link from "next/link";
import { Phone } from "lucide-react";
import Wrapper from "./Wrapper";
import StoreStatus from "./StoreStatus";
import TopBarMessages from "./TopBarMessages";
import type { WorkingHoursDay } from "@/lib/api";
import { telHref } from "@/lib/site-contact";
import { formatPrice } from "@/lib/utils";

const links = [
  { label: "Brendovi", href: "/nasi-brendovi" },
  { label: "O nama", href: "/o-nama" },
  { label: "Reklamacije", href: "/reklamacije" },
];

interface Props {
  phone: string;
  week: WorkingHoursDay[];
  /** Prag za besplatnu dostavu iz panela (Dostava); bez njega nema ni poruke */
  freeAbove: number | null;
}

/** Tamna traka iznad menija; telefon i radno vreme su iz panela (Podešavanja → Sajt) */
export default function TopBar({ phone, week, freeAbove }: Props) {
  const messages = [
    ...(freeAbove ? [`Besplatna dostava za narudžbine preko ${formatPrice(freeAbove)}`] : []),
    "Preko 5.000 proizvoda za kupatilo",
    "Keramika i oprema vodećih svetskih brendova",
    "Dostava širom Srbije",
  ];

  return (
    <div className="over-scrollbar relative z-50 bg-[#18191b] text-[13px] sm:text-sm text-white/85">
      <Wrapper className="grid h-11 grid-cols-[1fr_auto] items-center gap-4 xl:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center gap-5">
          <span className="hidden lg:inline-flex"><StoreStatus week={week} /></span>
          {phone && (
            <>
              <span className="hidden h-3.5 w-px bg-white/15 lg:block" aria-hidden />
              <a href={telHref(phone)} className="group inline-flex items-center gap-2 whitespace-nowrap font-medium text-white">
                <Phone size={15} strokeWidth={1.8} className="text-[#f97316]" aria-hidden />
                <span className="decoration-[#f97316] underline-offset-4 group-hover:underline">{phone}</span>
              </a>
            </>
          )}
        </div>
        <div className="hidden xl:block"><TopBarMessages messages={messages} /></div>
        <div className="flex items-center justify-end">
          <span className="lg:hidden"><StoreStatus week={week} /></span>
          <nav aria-label="Brzi linkovi" className="hidden items-center gap-6 lg:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="transition-colors hover:text-[#f97316]">{l.label}</Link>
            ))}
          </nav>
        </div>
      </Wrapper>
    </div>
  );
}
