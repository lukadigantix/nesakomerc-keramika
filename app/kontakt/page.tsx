import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Wrapper from "@/components/layout/Wrapper";
import { MapPin, Phone, Mail } from "lucide-react";
import { Map, MapMarker, MarkerContent } from "@/components/ui/map";
import ContactForm from "@/components/ui/ContactForm";
import { getFooterSettings, getWorkingHoursDisplay } from "@/lib/api";
import { hoursText, telHref } from "@/lib/site-contact";

const SECOND_PHONE = "+381 35 8814 099";

export async function generateMetadata(): Promise<Metadata> {
  const [{ data: contact }, { data: hours }] = await Promise.all([getFooterSettings(), getWorkingHoursDisplay()]);
  const details = [
    contact.phone && `Telefon: ${contact.phone}`,
    contact.email && `Email: ${contact.email}`,
    hoursText(hours) && `Radno vreme: ${hoursText(hours)}`,
    [contact.street, contact.city].filter(Boolean).join(", "),
  ].filter(Boolean).join(". ");

  return {
    title: "Kontakt — Javite nam se, tu smo za vas",
    description: `Kontaktirajte Neša Komerc Keramika u Svilajncu. ${details}.`,
    alternates: { canonical: "/kontakt" },
    openGraph: {
      type: "website",
      title: "Kontakt | Neša Komerc Keramika",
      description:
        "Posetite nas u Svilajncu ili nas kontaktirajte telefonom i emailom. Radno vreme i lokacija na mapi.",
      url: "/kontakt",
      images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Kontakt — Neša Komerc Keramika" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Kontakt | Neša Komerc Keramika",
      description: "Posetite nas u Svilajncu ili nas kontaktirajte telefonom i emailom.",
      images: ["/og-image.jpg"],
    },
  };
}

export default async function KontaktPage() {
  const { data: contact } = await getFooterSettings();
  // Podatak koji je u panelu prazan ne prikazuje se
  const details = [
    { label: "Telefon", Icon: Phone, lines: contact.phone ? [contact.phone, SECOND_PHONE] : [] },
    { label: "Email", Icon: Mail, lines: [contact.email] },
    { label: "Adresa", Icon: MapPin, lines: [contact.street, contact.city] },
  ].map((d) => ({ ...d, lines: d.lines.filter(Boolean) })).filter((d) => d.lines.length);

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#fafafa" }}>
      {/* Hero */}
      <div className="pt-28 pb-8" style={{ background: "linear-gradient(to right, #e11d1b, #f97316)" }}>
        <Wrapper>
          <div className="flex items-center gap-2 text-xs mb-6" style={{ color: "rgba(255,255,255,0.6)" }}>
            <Link href="/" className="hover:text-white transition-colors duration-150">Početna</Link>
            <span>/</span>
            <span className="text-white">Kontakt</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">Kontakt</h1>
          <p className="text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>
            Tu smo za vas javite nam se na bilo koji način
          </p>
        </Wrapper>
      </div>

      {/* Two boxes */}
      <div className="pt-12 lg:pt-16">
        <Wrapper>
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-stretch">

            {/* Left box — info + map */}
            <div className="w-full lg:w-1/2 rounded-2xl overflow-hidden shadow-sm border border-zinc-100 bg-white lg:flex lg:flex-col">

              {/* Mobile: horizontal list */}
              <div className="divide-y divide-zinc-100 lg:hidden">
                {details.map(({ label, Icon, lines }) => (
                  <div key={label} className="flex items-center gap-4 px-6 py-5">
                    <div className="w-10 h-10 rounded-full bg-zinc-50 flex items-center justify-center shrink-0">
                      <Icon size={16} strokeWidth={1.8} style={{ color: "#e11d1b" }} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400 mb-0.5">{label}</p>
                      <p className="text-sm font-medium text-zinc-800">{lines[0]}</p>
                      {lines[1] && <p className="text-xs text-zinc-400">{lines[1]}</p>}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop: columns */}
              <div className="hidden lg:block px-6 py-6 border-b border-zinc-100">
                <div className="grid grid-flow-col auto-cols-fr divide-x divide-zinc-100">
                  {details.map(({ label, Icon, lines }) => (
                    <div key={label} className="flex flex-col items-center text-center gap-3 px-2">
                      <div className="w-10 h-10 rounded-full bg-zinc-50 flex items-center justify-center shrink-0">
                        <Icon size={16} strokeWidth={1.8} style={{ color: "#e11d1b" }} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400 mb-1">{label}</p>
                        <p className="text-sm font-medium text-zinc-800 wrap-anywhere">{lines[0]}</p>
                        {lines[1] && <p className="text-xs text-zinc-400">{lines[1]}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Desktop: map */}
              <div className="hidden lg:flex flex-1">
                <Map center={[21.20514591349281, 44.258725534849624]} zoom={11} theme="light">
                  <MapMarker longitude={21.20514591349281} latitude={44.258725534849624}>
                    <MarkerContent>
                      <div className="flex flex-col items-center">
                        <div className="bg-white rounded-xl shadow-lg p-1.5 border border-zinc-100">
                          <img src="/logo.avif" alt="Nesa Komerc" className="h-8 w-auto" />
                        </div>
                      </div>
                    </MarkerContent>
                  </MapMarker>
                </Map>
              </div>

            </div>

            {/* Right box — form */}
            <div id="poruka" className="w-full lg:w-1/2 scroll-mt-28 rounded-2xl shadow-sm border border-zinc-100 p-6 sm:p-10 flex flex-col justify-center bg-white">
              <h2 className="text-xl font-bold text-zinc-950 mb-6">Pošaljite nam poruku</h2>
              <Suspense><ContactForm /></Suspense>
            </div>

          </div>
        </Wrapper>
      </div>

      {/* 3 contact department cards */}
      <div className="pb-16 pt-10">
        <Wrapper>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

            {/* Prodaja */}
            <div className="rounded-2xl border border-zinc-100 bg-white p-8 flex flex-col gap-5 shadow-sm">
              <div className="w-14 h-14 rounded-xl bg-zinc-50 flex items-center justify-center">
                <Phone size={28} strokeWidth={1.6} className="text-zinc-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-zinc-950 mb-1.5">Prodaja</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Naš tim je spreman da vam pomogne pri izboru proizvoda i ponudi best cenu.
                </p>
              </div>
              <div className="flex items-center gap-3 mt-auto">
                {contact.email && (
                <a
                  href={`mailto:${contact.email}`}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full border border-zinc-200 text-sm font-medium text-zinc-600 hover:bg-zinc-50 transition-colors duration-150"
                >
                  <Mail size={14} strokeWidth={1.8} />
                  Email
                </a>
                )}
                {contact.phone && (
                <a
                  href={telHref(contact.phone)}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full border border-zinc-200 text-sm font-medium text-zinc-600 hover:bg-zinc-50 transition-colors duration-150"
                >
                  <Phone size={14} strokeWidth={1.8} />
                  Pozovite
                </a>
                )}
              </div>
            </div>

            {/* Reklamacije */}
            <div className="rounded-2xl border border-zinc-100 bg-white p-8 flex flex-col gap-5 shadow-sm">
              <div className="w-14 h-14 rounded-xl bg-zinc-50 flex items-center justify-center">
                <Mail size={28} strokeWidth={1.6} className="text-zinc-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-zinc-950 mb-1.5">Reklamacije</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Imate problem sa narudžbinom? Kontaktirajte nas i rešićemo ga u najkraćem roku.
                </p>
              </div>
              <div className="mt-auto">
                <Link
                  href="/reklamacije"
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full border border-zinc-200 text-sm font-medium text-zinc-600 hover:bg-zinc-50 transition-colors duration-150"
                >
                  <Mail size={14} strokeWidth={1.8} />
                  Podnesi reklamaciju
                </Link>
              </div>
            </div>

            {/* Poseta salonu */}
            <div className="rounded-2xl border border-zinc-100 bg-white p-8 flex flex-col gap-5 shadow-sm">
              <div className="w-14 h-14 rounded-xl bg-zinc-50 flex items-center justify-center">
                <MapPin size={28} strokeWidth={1.6} className="text-zinc-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-zinc-950 mb-1.5">Poseta salonu</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Posetite nas u salonu i pogledajte kompletan izložbeni prostor uživo.
                </p>
              </div>
              <div className="mt-auto">
                <a
                  href="https://maps.app.goo.gl/xdVjfMj4qEQSSJoL6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full border border-zinc-200 text-sm font-medium text-zinc-600 hover:bg-zinc-50 transition-colors duration-150"
                >
                  <MapPin size={14} strokeWidth={1.8} />
                  Putanja do salona
                </a>
              </div>
            </div>

          </div>
        </Wrapper>
      </div>

      {/* Map — mobile only, full width */}
      <div className="h-80 lg:hidden">
        <Map center={[21.20514591349281, 44.258725534849624]} zoom={11} theme="light">
          <MapMarker longitude={21.20514591349281} latitude={44.258725534849624}>
            <MarkerContent>
              <div className="flex flex-col items-center">
                <div className="bg-white rounded-xl shadow-lg p-1.5 border border-zinc-100">
                  <img src="/logo.avif" alt="Nesa Komerc" className="h-8 w-auto" />
                </div>
              </div>
            </MarkerContent>
          </MapMarker>
        </Map>
      </div>
    </div>
  );
}
