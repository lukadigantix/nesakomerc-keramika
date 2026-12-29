import type { Metadata } from "next";
import Link from "next/link";
import Wrapper from "@/components/layout/Wrapper";
import UnsubscribeForm from "@/components/ui/UnsubscribeForm";

// Ovde vodi link „Odjavite se“ iz mejla sa novostima; ?id= je id prijave
export const metadata: Metadata = {
  title: "Odjava sa novosti",
  robots: { index: false, follow: false },
};

export default async function OdjavaPage({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) {
  const { id } = await searchParams;

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#fafafa" }}>
      <div className="pt-28 pb-8" style={{ background: "linear-gradient(to right, #e11d1b, #f97316)" }}>
        <Wrapper>
          <div className="flex items-center gap-2 text-xs mb-6" style={{ color: "rgba(255,255,255,0.6)" }}>
            <Link href="/" className="hover:text-white transition-colors duration-150">Početna</Link>
            <span>/</span>
            <span className="text-white">Odjava sa novosti</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">Odjava sa novosti</h1>
        </Wrapper>
      </div>

      <Wrapper>
        <div className="py-12 lg:py-16">
          <UnsubscribeForm id={typeof id === "string" ? id : ""} />
        </div>
      </Wrapper>
    </div>
  );
}
