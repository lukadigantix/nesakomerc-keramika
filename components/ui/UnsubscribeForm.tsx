"use client";

import Link from "next/link";
import { useState } from "react";
import { unsubscribeNewsletter } from "@/lib/newsletter";

// Odjava tek na klik: programi za poštu sami otvaraju linkove iz mejla radi provere
export default function UnsubscribeForm({ id }: { id: string }) {
  const [state, setState] = useState<"ready" | "sending" | "done">("ready");
  const [error, setError] = useState("");

  async function handleClick() {
    setState("sending"); setError("");
    try {
      await unsubscribeNewsletter(id);
      setState("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odjava nije uspela. Pokušajte ponovo.");
      setState("ready");
    }
  }

  return (
    <div className="max-w-xl rounded-2xl border border-zinc-100 bg-white shadow-sm p-6 sm:p-8" aria-live="polite">
      {state === "done" ? (
        <>
          <h2 className="text-xl font-bold text-zinc-900 mb-2">Odjavljeni ste</h2>
          <p className="text-sm text-zinc-500 mb-6">Više vam nećemo slati novosti i akcije. Mejlovi o vašim narudžbinama stižu i dalje.</p>
          <Link href="/proizvodi" className="inline-flex items-center justify-center h-12 px-6 rounded-xl text-sm font-semibold text-white transition-opacity duration-150 hover:opacity-90" style={{ backgroundColor: "#e11d1b" }}>
            Pogledajte ponudu
          </Link>
        </>
      ) : id ? (
        <>
          <p className="text-sm text-zinc-600 mb-6">Kliknite na dugme ako više ne želite da vam šaljemo novosti i akcije.</p>
          {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-5">{error}</p>}
          <button type="button" onClick={handleClick} disabled={state === "sending"} className="h-12 px-6 rounded-xl text-sm font-semibold text-white cursor-pointer transition-opacity duration-150 hover:opacity-90 active:opacity-80 disabled:opacity-60" style={{ backgroundColor: "#e11d1b" }}>
            {state === "sending" ? "Odjavljivanje..." : "Odjavi me"}
          </button>
        </>
      ) : (
        <p className="text-sm text-zinc-600">Link za odjavu nije ceo. Otvorite ga ponovo iz mejla ili nam pišite preko <Link href="/kontakt" className="font-medium text-zinc-900 underline">kontakt strane</Link>.</p>
      )}
    </div>
  );
}
