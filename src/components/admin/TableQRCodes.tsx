"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, Loader2, Printer } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { inputClass } from "@/components/admin/ui";
import { SITE_URL } from "@/lib/site";

/**
 * One QR code per table. Scanning opens /t/<table> on this website, which puts the
 * customer's phone in "Table N" mode so their order goes straight to the Orders screen.
 */
export function TableQRCodes({
  cafeId,
  cafeName,
  tableCount,
  accessCode,
  onSaved,
}: {
  cafeId: string;
  cafeName: string;
  tableCount: number;
  /** The private demo key: QR codes carry it so a scan opens the site without the "Private demo" page. */
  accessCode: string | null;
  onSaved: (count: number) => void;
}) {
  const supabase = getBrowserSupabase();
  const [count, setCount] = useState(String(tableCount));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [codes, setCodes] = useState<{ table: number; url: string; svg: string }[]>([]);
  // The QR codes always point at the cafe's own web address (set once the domain is connected),
  // whichever link this dashboard happens to be opened on.
  const origin = SITE_URL ?? (typeof window === "undefined" ? "" : window.location.origin);

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      Array.from({ length: tableCount }, async (_, i) => {
        const url = `${origin}/t/${i + 1}${accessCode ? `?access=${encodeURIComponent(accessCode)}` : ""}`;
        const svg = await QRCode.toString(url, {
          type: "svg",
          margin: 1,
          errorCorrectionLevel: "M",
          color: { dark: "#1a120bff", light: "#ffffffff" },
        });
        return { table: i + 1, url, svg };
      }),
    ).then((list) => !cancelled && setCodes(list));
    return () => {
      cancelled = true;
    };
  }, [tableCount, origin, accessCode]);

  const save = async () => {
    const n = Number(count);
    if (!Number.isInteger(n) || n < 1 || n > 200) return setMessage("Enter a number of tables from 1 to 200.");
    setBusy(true);
    const { error } = await supabase.from("cafes").update({ table_count: n }).eq("id", cafeId);
    setBusy(false);
    if (error) return setMessage("Couldn't save. Please try again.");
    setMessage(null);
    onSaved(n);
  };

  const download = async (table: number, url: string) => {
    const png = await QRCode.toDataURL(url, {
      width: 1024,
      margin: 2,
      color: { dark: "#1a120bff", light: "#ffffffff" },
    });
    const a = document.createElement("a");
    a.href = png;
    a.download = `table-${table}-qr.png`;
    a.click();
  };

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <label className="block w-36">
          <span className="mb-1.5 block text-sm text-latte/85">Number of tables</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={200}
            value={count}
            onChange={(e) => setCount(e.target.value)}
            className={inputClass}
          />
        </label>
        <button
          onClick={save}
          disabled={busy || Number(count) === tableCount}
          className="flex items-center gap-2 rounded-full border border-honey/60 px-5 py-3 text-sm text-honey disabled:opacity-40"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Update
        </button>
        <button
          onClick={() => window.print()}
          className="ml-auto flex items-center gap-2 rounded-full bg-honey px-5 py-3 text-sm font-medium text-espresso"
        >
          <Printer className="h-4 w-4" /> Print all
        </button>
      </div>
      {message && <p className="mt-2 text-sm text-[#f0a58a] print:hidden">{message}</p>}
      <p className="mt-3 text-xs text-latte/50 print:hidden">
        Stick one on each table. Customers scan, add dishes to the cart and tap “Place order”; the order comes to your
        WhatsApp and the Orders tab with the table number. Codes point to{" "}
        <span className="text-latte/80">{origin}</span>.
      </p>

      <ul className="print-area mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 print:mt-0 print:grid-cols-2 print:gap-6">
        {codes.map(({ table, url, svg }) => (
          <li
            key={table}
            className="break-inside-avoid rounded-2xl bg-white p-4 text-center text-[#1a120b] print:rounded-xl print:border print:border-[#1a120b]/20 print:p-6"
          >
            <p className="text-[10px] tracking-[0.3em] uppercase opacity-70">{cafeName}</p>
            <p className="mt-1 font-display text-2xl font-semibold print:text-4xl">Table {table}</p>
            {/* SVG made locally by the qrcode library from our own URL. */}
            <div className="mx-auto mt-2 w-full max-w-48 print:max-w-60" dangerouslySetInnerHTML={{ __html: svg }} />
            <p className="mt-2 text-xs font-medium print:text-sm">Scan to see the menu &amp; order</p>
            <p className="mt-0.5 truncate text-[9px] opacity-50">{url.replace(/^https?:\/\//, "")}</p>
            <button
              onClick={() => download(table, url)}
              className="mx-auto mt-3 flex items-center gap-1.5 rounded-full border border-[#1a120b]/20 px-3 py-1.5 text-xs print:hidden"
            >
              <Download className="h-3.5 w-3.5" /> PNG
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
