"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy, Download, Loader2, Share2 } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { inputClass } from "@/components/admin/ui";
import { drawBillCard, drawThanksPoster } from "@/components/admin/cards";

type Cafe = {
  name: string;
  upi_id: string | null;
  address: string | null;
  city: string | null;
  instagram: string | null;
  opens_at: string | null;
  closes_at: string | null;
};

const UPI_PATTERN = /^[A-Za-z0-9._-]{2,128}@[A-Za-z]{2,64}$/;

const clock = (t: string | null) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
};

/** A short area name for the poster, e.g. "Patel Nagar, Bhopal". */
const shortPlace = (cafe: Cafe) => {
  const parts = (cafe.address ?? "").split(",").map((p) => p.trim());
  const area = parts.find((p) => /nagar|colony|road|market|chowk|square|sector|area/i.test(p));
  return [area, cafe.city].filter(Boolean).join(", ");
};

/**
 * The three WhatsApp replies for a table order: confirm it, send the bill with a UPI QR after serving,
 * and say thank you with a poster after payment. On a phone, "Send" opens WhatsApp's share screen.
 */
export function CustomerReplies({ cafeId }: { cafeId: string }) {
  const supabase = getBrowserSupabase();
  const [cafe, setCafe] = useState<Cafe | null>(null);

  useEffect(() => {
    supabase
      .from("cafes")
      .select("name, upi_id, address, city, instagram, opens_at, closes_at")
      .eq("id", cafeId)
      .single()
      .then(({ data }) => data && setCafe(data as Cafe));
  }, [supabase, cafeId]);

  if (!cafe) {
    return (
      <div className="grid h-40 place-items-center text-latte/60">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-latte/60">
        When an order arrives on WhatsApp, send these three replies in the customer&apos;s chat. On your phone, tap{" "}
        <span className="text-foam">Send</span>, choose WhatsApp, then the customer&apos;s chat.
      </p>
      <ConfirmStep cafe={cafe} />
      <BillStep cafe={cafe} cafeId={cafeId} onUpiSaved={(upi_id) => setCafe({ ...cafe, upi_id })} />
      <ThanksStep cafe={cafe} />
    </div>
  );
}

function Step({ n, title, when, children }: { n: number; title: string; when: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-latte/15 p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-honey text-sm font-semibold text-espresso">
          {n}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl leading-tight text-foam">{title}</h2>
          <p className="text-xs text-latte/50">{when}</p>
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function MessageBox({ text }: { text: string }) {
  return (
    <p className="rounded-xl bg-[#0b2b1f] px-4 py-3 text-sm whitespace-pre-line text-[#e8f5ee]">
      {text.replace(/\*/g, "")}
    </p>
  );
}

/** Copy the message, and (with an image) share or download it. */
function Actions({ text, image, filename }: { text: string; image?: Blob | null; filename?: string }) {
  const [copied, setCopied] = useState(false);
  const file = image && filename ? new File([image], filename, { type: "image/png" }) : null;
  const canShare =
    typeof navigator !== "undefined" &&
    !!navigator.canShare &&
    (file ? navigator.canShare({ files: [file] }) : navigator.canShare({ text }));

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const share = () => navigator.share(file ? { files: [file], text } : { text }).catch(() => {});
  const download = () => {
    if (!image || !filename) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(image);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {canShare && (
        <button
          onClick={share}
          className="flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-medium text-black"
        >
          <Share2 className="h-4 w-4" /> Send
        </button>
      )}
      <button
        onClick={copy}
        className="flex items-center gap-2 rounded-full border border-latte/20 px-4 py-2.5 text-sm text-latte hover:border-honey hover:text-honey"
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy message"}
      </button>
      {image && (
        <button
          onClick={download}
          className="flex items-center gap-2 rounded-full border border-latte/20 px-4 py-2.5 text-sm text-latte hover:border-honey hover:text-honey"
        >
          <Download className="h-4 w-4" /> Save image
        </button>
      )}
    </div>
  );
}

/** Shows a generated image; keeps one object URL per blob. */
function Preview({ image, alt }: { image: Blob | null; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!image) return;
    const u = URL.createObjectURL(image);
    const show = async () => setUrl(u);
    show();
    return () => URL.revokeObjectURL(u);
  }, [image]);
  return (
    <div className="mt-4 aspect-[4/5] w-full max-w-64 overflow-hidden rounded-xl border border-latte/10 bg-roast">
      {image && url ? (
        // eslint-disable-next-line @next/next/no-img-element -- a local blob preview, not a page image
        <img src={url} alt={alt} className="h-full w-full object-cover" />
      ) : (
        <div className="grid h-full place-items-center text-latte/40">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      )}
    </div>
  );
}

function ConfirmStep({ cafe }: { cafe: Cafe }) {
  const message = `✅ *Order confirmed!*\n\nThank you for ordering at ${cafe.name}. We're preparing your food now and will serve it at your table shortly. 🍽️`;
  return (
    <Step n={1} title="Order confirmed" when="As soon as the order arrives">
      <MessageBox text={message} />
      <Actions text={message} />
    </Step>
  );
}

function BillStep({ cafe, cafeId, onUpiSaved }: { cafe: Cafe; cafeId: string; onUpiSaved: (upi: string) => void }) {
  const supabase = getBrowserSupabase();
  const [upi, setUpi] = useState(cafe.upi_id ?? "");
  const [upiError, setUpiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [table, setTable] = useState("");
  const [amount, setAmount] = useState("");
  const [image, setImage] = useState<Blob | null>(null);

  const amountNum = Number(amount);
  const tableNum = Number(table);
  const validAmount = Number.isFinite(amountNum) && amountNum >= 1 && amountNum <= 100000;
  const validTable = Number.isInteger(tableNum) && tableNum >= 1 && tableNum <= 200 ? tableNum : null;

  // Redraw the bill as the owner types (after a short pause), so "Send" can share it instantly.
  useEffect(() => {
    if (!cafe.upi_id || !validAmount) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      drawBillCard({ cafeName: cafe.name, upiId: cafe.upi_id!, table: validTable, amount: Math.round(amountNum) }).then(
        (blob) => !cancelled && setImage(blob),
      );
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cafe.name, cafe.upi_id, amountNum, validAmount, validTable]);

  const saveUpi = async () => {
    const value = upi.trim();
    if (!UPI_PATTERN.test(value)) return setUpiError("That doesn't look like a UPI ID. It looks like name@okaxis.");
    setSaving(true);
    const { error } = await supabase.from("cafes").update({ upi_id: value }).eq("id", cafeId);
    setSaving(false);
    if (error) return setUpiError("Couldn't save. Please try again.");
    setUpiError(null);
    onUpiSaved(value);
  };

  const total = validAmount ? `₹${Math.round(amountNum).toLocaleString("en-IN")}` : "₹…";
  const message = `🍽️ Your food has been served${validTable ? ` at Table ${validTable}` : ""}. Enjoy your meal!\n\n🧾 *Your bill: ${total}*\nScan the QR to pay with any UPI app (GPay, PhonePe, Paytm), or pay at the counter.`;

  return (
    <Step n={2} title="Food served, here's the bill" when="After the food reaches the table">
      {!cafe.upi_id || upi !== cafe.upi_id ? (
        <div className="mb-4 rounded-xl border border-honey/30 bg-honey/5 p-4">
          <label className="block">
            <span className="mb-1.5 block text-sm text-latte/85">
              {cafe.upi_id ? "Change UPI ID" : "First, add the UPI ID that should receive payments"}
            </span>
            <div className="flex gap-2">
              <input
                value={upi}
                onChange={(e) => setUpi(e.target.value)}
                placeholder="e.g. brewandbloom@okaxis"
                autoCapitalize="none"
                className={inputClass}
              />
              <button
                onClick={saveUpi}
                disabled={saving}
                className="shrink-0 rounded-full bg-honey px-5 text-sm font-medium text-espresso disabled:opacity-60"
              >
                Save
              </button>
            </div>
          </label>
          {upiError && <p className="mt-2 text-sm text-[#f0a58a]">{upiError}</p>}
        </div>
      ) : (
        <p className="mb-4 text-xs text-latte/50">
          Payments go to <span className="text-latte">{cafe.upi_id}</span>
          {/\.demo@/.test(cafe.upi_id) && (
            <span className="text-[#f0a58a]"> (a demo ID, change it to your real one)</span>
          )}
          .{" "}
          <button onClick={() => setUpi("")} className="text-honey underline-offset-2 hover:underline">
            Change
          </button>
        </p>
      )}

      {cafe.upi_id && (
        <>
          <div className="flex gap-3">
            <label className="block w-28">
              <span className="mb-1.5 block text-sm text-latte/85">Table</span>
              <input
                type="number"
                inputMode="numeric"
                value={table}
                onChange={(e) => setTable(e.target.value)}
                placeholder="5"
                className={inputClass}
              />
            </label>
            <label className="block flex-1">
              <span className="mb-1.5 block text-sm text-latte/85">Bill amount (₹)</span>
              <input
                type="number"
                inputMode="numeric"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setImage(null);
                }}
                placeholder="From the order message, e.g. 240"
                className={inputClass}
              />
            </label>
          </div>
          {validAmount ? (
            <>
              <div className="mt-4">
                <MessageBox text={message} />
              </div>
              <Preview image={image} alt="Bill with UPI QR code" />
              <Actions text={message} image={image} filename={`bill-${validTable ?? "order"}-${amount}.png`} />
            </>
          ) : (
            <p className="mt-3 text-xs text-latte/50">Enter the amount to make the payment QR.</p>
          )}
        </>
      )}
    </Step>
  );
}

function ThanksStep({ cafe }: { cafe: Cafe }) {
  const [image, setImage] = useState<Blob | null>(null);
  const hours = cafe.opens_at && cafe.closes_at ? `Open ${clock(cafe.opens_at)} – ${clock(cafe.closes_at)}` : "";
  const place = [shortPlace(cafe), hours].filter(Boolean).join("  ·  ");

  useEffect(() => {
    let cancelled = false;
    drawThanksPoster({ cafeName: cafe.name, photo: "/story/lake-dusk.webp", instagram: cafe.instagram, place }).then(
      (blob) => !cancelled && setImage(blob),
    );
    return () => {
      cancelled = true;
    };
  }, [cafe.name, cafe.instagram, place]);

  const message = `💛 *Payment received, thank you!*\n\nThank you for spending your time with us at ${cafe.name}. We hope you enjoyed it. Visit again soon! ☕${
    cafe.instagram ? `\n\n📸 instagram.com/${cafe.instagram}` : ""
  }`;

  return (
    <Step n={3} title="Thank you & visit again" when="After the customer pays">
      <MessageBox text={message} />
      <Preview image={image} alt="Thank-you poster" />
      <Actions text={message} image={image} filename="thank-you.png" />
    </Step>
  );
}
