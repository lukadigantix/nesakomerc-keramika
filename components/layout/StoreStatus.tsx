"use client";

import { useSyncExternalStore } from "react";
import type { WorkingHoursDay } from "@/lib/api";

// Da li salon sada radi, po beogradskom vremenu. Server ne zna „sada“, pa se status crta tek u pregledaču.

const ON_DAY = ["", "u ponedeljak", "u utorak", "u sredu", "u četvrtak", "u petak", "u subotu", "u nedelju"];
const DAY_NO: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** „dan:minut u danu“; string je stabilan snimak za useSyncExternalStore */
function snapshot() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Belgrade", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return `${DAY_NO[p.weekday]}:${Number(p.hour) * 60 + Number(p.minute)}`;
}

const subscribe = (notify: () => void) => {
  const timer = window.setInterval(notify, 30_000);
  return () => window.clearInterval(timer);
};

const minutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
const hhmm = (time: string) => time.slice(0, 5);

function statusAt(week: WorkingHoursDay[], day: number, now: number): { open: boolean; text: string; detail?: string } | null {
  const today = week.find((d) => d.dayOfWeek === day);
  if (today?.isOpen && today.openTime && today.closeTime) {
    const from = minutes(today.openTime);
    const to = minutes(today.closeTime);
    if (now >= from && now < to) {
      return { open: true, text: to - now <= 60 ? `Zatvaramo u ${hhmm(today.closeTime)}` : `Otvoreno do ${hhmm(today.closeTime)}` };
    }
    if (now < from) return { open: false, text: "Zatvoreno", detail: `otvaramo u ${hhmm(today.openTime)}` };
  }
  for (let i = 1; i <= 7; i++) {
    const n = ((day - 1 + i) % 7) + 1;
    const next = week.find((d) => d.dayOfWeek === n);
    if (next?.isOpen && next.openTime) return { open: false, text: "Zatvoreno", detail: `otvaramo ${i === 1 ? "sutra" : ON_DAY[n]} u ${hhmm(next.openTime)}` };
  }
  return null;
}

export default function StoreStatus({ week }: { week: WorkingHoursDay[] }) {
  const now = useSyncExternalStore(subscribe, snapshot, () => null);
  const status = now && statusAt(week, ...(now.split(":").map(Number) as [number, number]));
  if (!status) return null;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className="relative flex size-2">
        {status.open && <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#3ddc84] opacity-75 motion-reduce:hidden" />}
        <span className={`relative inline-flex size-2 rounded-full ${status.open ? "bg-[#3ddc84]" : "bg-[#f97066]"}`} />
      </span>
      <span>
        {status.text}
        {status.detail && (
          // Na telefonu je pored broja mesta samo za „Zatvoreno“
          <span className="max-sm:hidden">
            <span className="sr-only">, </span>
            <span aria-hidden className="mx-2 inline-block h-[0.8em] w-px bg-current align-[-0.06em] opacity-35" />
            {status.detail}
          </span>
        )}
      </span>
    </span>
  );
}
