"use client";

import { useEffect, useState } from "react";
import { formatTime, isOpenNow } from "@/lib/hours";

/** Live "Open now / Closed" pill. Rendered on the client so it reflects the visitor's current time. */
export function OpenBadge({ opensAt, closesAt, className = "" }: { opensAt: string; closesAt: string; className?: string }) {
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const update = () => setOpen(isOpenNow(opensAt, closesAt));
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [opensAt, closesAt]);

  if (open === null) return <span className={`inline-block h-7 w-40 ${className}`} />;

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur ${
        open ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-rose-300/30 bg-rose-300/10 text-rose-200"
      } ${className}`}
    >
      <span className="relative flex h-2 w-2">
        {open && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${open ? "bg-emerald-400" : "bg-rose-300"}`} />
      </span>
      {open ? `Open now · until ${formatTime(closesAt)}` : `Closed · opens ${formatTime(opensAt)}`}
    </span>
  );
}
