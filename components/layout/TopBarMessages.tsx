"use client";

import { useEffect, useState } from "react";

/** Poruke u sredini gornje trake: na 4 s nova klizne odozdo, a dok je miš na njima stoje */
export default function TopBarMessages({ messages }: { messages: string[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || messages.length < 2) return;
    const timer = window.setInterval(() => setCurrent((i) => (i + 1) % messages.length), 4000);
    return () => window.clearInterval(timer);
  }, [paused, messages.length]);

  return (
    <p onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} className="relative h-6 overflow-hidden leading-6">
      <span key={current} className="topbar-message flex items-center justify-center gap-2.5 whitespace-nowrap">
        <span className="size-1 rotate-45 bg-[#f97316]" aria-hidden />
        {messages[current]}
        <span className="size-1 rotate-45 bg-[#f97316]" aria-hidden />
      </span>
    </p>
  );
}
