import type { Metadata } from "next";
import { Poppins, Geist } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import NavbarWrapper, { NavbarFallback } from "@/components/layout/NavbarWrapper";
import FooterWrapper from "@/components/layout/FooterWrapper";
import LayoutShell from "@/components/layout/LayoutShell";
import PageLoader from "@/components/ui/PageLoader";
import BackToTop from "@/components/ui/BackToTop";
import { CartProvider } from "@/lib/cart";
import { AuthProvider } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { SITE_URL } from "@/lib/seo";
import SiteJsonLd from "@/components/SiteJsonLd";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const siteUrl = SITE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Neša Komerc Keramika — Keramika i kupatilska oprema, Svilajnac",
    template: "%s | Neša Komerc Keramika",
  },
  description:
    "Specijalizovani salon za keramiku i kupatilsku opremu u Svilajncu. Preko 5.000 proizvoda — pločice, sanitarije, baterije, kade, tuš kabine, ogledala i kupatilski nameštaj vodećih svetskih brendova. Brza dostava širom Srbije.",
  keywords: [
    "keramika",
    "kupatilska oprema",
    "pločice",
    "sanitarije",
    "baterije",
    "kade",
    "tuš kabine",
    "ogledala",
    "kupatilski nameštaj",
    "Svilajnac",
    "Srbija",
    "salon keramike",
  ],
  authors: [{ name: "Neša Komerc Keramika", url: siteUrl }],
  creator: "Neša Komerc Keramika",
  publisher: "Neša Komerc Keramika",
  formatDetection: { telephone: false },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "sr_RS",
    url: siteUrl,
    siteName: "Neša Komerc Keramika",
    title: "Neša Komerc Keramika — Keramika i kupatilska oprema, Svilajnac",
    description:
      "Specijalizovani salon za keramiku i kupatilsku opremu u Svilajncu. Preko 5.000 proizvoda — pločice, sanitarije, baterije, kade, tuš kabine i kupatilski nameštaj.",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Neša Komerc Keramika — salon keramike u Svilajncu",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Neša Komerc Keramika — Keramika i kupatilska oprema",
    description:
      "Specijalizovani salon za keramiku i kupatilsku opremu u Svilajncu. Preko 5.000 proizvoda vodećih svetskih brendova.",
    images: ["/og-image.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="sr" className={cn("h-full", "antialiased", poppins.variable, "font-sans", geist.variable)}>
      <body className="min-h-full flex flex-col">
        <Suspense><SiteJsonLd /></Suspense>
        <PageLoader />
        <BackToTop />
        <AuthProvider>
          <CartProvider>
            <Suspense>
              <LayoutShell
                navbar={<Suspense fallback={<NavbarFallback />}><NavbarWrapper /></Suspense>}
                footer={<Suspense><FooterWrapper /></Suspense>}
              >
                <Suspense>{children}</Suspense>
              </LayoutShell>
            </Suspense>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
