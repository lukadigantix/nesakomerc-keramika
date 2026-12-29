import JsonLd from "@/components/JsonLd";
import { getFooterSettings, getWorkingHours } from "@/lib/api";
import { openingHours, postalAddress, socialLink } from "@/lib/site-contact";
import { RETURN_POLICY_LD, SITE_URL } from "@/lib/seo";

// Podaci o firmi za Google; kontakt i radno vreme su iz panela (Podešavanja → Sajt)
export default async function SiteJsonLd() {
  const [{ data: contact }, { data: days }] = await Promise.all([getFooterSettings(), getWorkingHours()]);

  return <JsonLd data={{
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Neša Komerc Keramika",
        url: SITE_URL,
        vatID: contact.pib || undefined,
        taxID: contact.pib || undefined,
        sameAs: [contact.instagram, contact.facebook, contact.tiktok, contact.twitter].map(socialLink).filter(Boolean),
        hasMerchantReturnPolicy: RETURN_POLICY_LD,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/nesa-komerc-logo.svg`,
          width: 270,
          height: 81,
        },
        contactPoint: {
          "@type": "ContactPoint",
          telephone: contact.phone || undefined,
          contactType: "customer service",
          availableLanguage: "Serbian",
          areaServed: "RS",
        },
        address: postalAddress(contact),
      },
      {
        "@type": "HomeGoodsStore",
        "@id": `${SITE_URL}/#local-business`,
        name: "Neša Komerc Keramika",
        image: `${SITE_URL}/og-image.jpg`,
        url: SITE_URL,
        telephone: contact.phone || undefined,
        email: contact.email || undefined,
        priceRange: "$$",
        description:
          "Specijalizovani salon za keramiku i kupatilsku opremu. Preko 5.000 proizvoda vodećih svetskih brendova.",
        address: postalAddress(contact),
        geo: {
          "@type": "GeoCoordinates",
          latitude: 44.258725534849624,
          longitude: 21.20514591349281,
        },
        openingHoursSpecification: openingHours(days),
        hasMap: "https://maps.app.goo.gl/xdVjfMj4qEQSSJoL6",
        currenciesAccepted: "RSD",
        paymentAccepted: "Cash, Credit Card",
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "Neša Komerc Keramika",
        description:
          "Specijalizovani salon za keramiku i kupatilsku opremu u Svilajncu.",
        publisher: { "@id": `${SITE_URL}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/proizvodi?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  }} />;
}
