"use client";

import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";

export interface ApiShipment {
  id: string;
  orderId: string;
  number: string;
  trackingUrl: string | null;
  courierLabel: string;
  status: string;
  statusLabel: string;
  location: string | null;
  expectedDelivery: string | null;
  history: { date: string | null; name: string; location: string | null }[];
}

const STEPS = [
  ["kreirana", "Prijavljena"],
  ["preuzeta", "Preuzeta"],
  ["u_isporuci", "U isporuci"],
  ["isporucena", "Isporučena"],
];

function fmt(date: string | null) {
  const d = date ? new Date(date) : null;
  if (!d || isNaN(d.getTime())) return "";
  return d.toLocaleString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Praćenje jedne pošiljke u detaljima narudžbine; pri otvaranju se status osveži kod kurira */
export default function ShipmentTracking({ shipment, token }: { shipment: ApiShipment; token: string }) {
  const [s, setS] = useState(shipment);

  useEffect(() => {
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/my-shipments/${shipment.id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => { if (active && d.success) setS(d.data); })
      .catch(() => {});
    return () => { active = false; };
  }, [shipment.id, token]);

  const step = Math.max(0, STEPS.findIndex(([key]) => key === s.status));

  return (
    <div className="rounded-xl border border-zinc-200 p-4 flex flex-col gap-3 max-w-lg">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs text-zinc-500">{s.courierLabel} pošiljka <span className="font-semibold text-zinc-800">{s.number}</span></p>
          <p className="text-sm font-semibold text-zinc-900 mt-0.5">{s.statusLabel}{s.location ? `, ${s.location}` : ""}</p>
        </div>
        {s.trackingUrl && (
          <a href={s.trackingUrl} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:underline">
            Prati kod kurira <ExternalLink size={12} strokeWidth={2} />
          </a>
        )}
      </div>
      {s.status !== "vracena" && (
        <ol className="grid grid-cols-4 gap-1" aria-label="Tok pošiljke">
          {STEPS.map(([key, label], i) => (
            <li key={key} aria-current={i === step ? "step" : undefined} className="min-w-0">
              <span className={`block h-1.5 rounded-full ${i <= step ? "bg-red-600" : "bg-zinc-200"}`} />
              <span className={`block mt-1.5 text-[11px] leading-tight ${i <= step ? "font-semibold text-zinc-800" : "text-zinc-400"}`}>{label}</span>
            </li>
          ))}
        </ol>
      )}
      {s.history.length > 0 && (
        <ul className="flex flex-col gap-1">
          {s.history.map((h, i) => (
            <li key={i} className="text-xs text-zinc-500 flex flex-wrap gap-x-2">
              <span className="text-zinc-400 tabular-nums">{fmt(h.date)}</span>
              <span className="text-zinc-700">{h.name}{h.location ? `, ${h.location}` : ""}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
