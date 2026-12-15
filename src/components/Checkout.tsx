"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { AlertCircle, Banknote, CheckCircle2, Smartphone } from "lucide-react";
import { rememberOrder } from "@/lib/reviews";
import { useCart } from "@/lib/cart";
import { useTable } from "@/lib/table";
import { formatPrice, whatsappOrderLink, type Payment } from "@/lib/whatsapp";
import { isDemoUpi, upiLink, upiQrPayload } from "@/lib/upi";
import { getPublicSupabase } from "@/lib/supabase-browser";
import { WhatsAppIcon } from "@/components/icons";

const PHONE_KEY = "cafe-phone-v1";
const NAME_KEY = "cafe-name-v1";

/** "+91 98765-43210", "098765 43210" and "9876543210" all become "9876543210". */
function normalizePhone(raw: string) {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}
const isPhone = (digits: string) => /^[6-9]\d{9}$/.test(digits);
const cleanName = (raw: string) => raw.trim().replace(/\s+/g, " ");
const isName = (name: string) => name.length >= 2 && name.length <= 40;

/** A short code that ties the WhatsApp message to the order in the owner's dashboard, e.g. "K7Q2M". */
function newRef() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

/**
 * The cart's checkout: the customer's name and WhatsApp number (remembered on this phone), how they'll pay
 * (UPI now, with the cafe's QR right here, or cash at the counter), then the order goes to the cafe on WhatsApp
 * and into the owner's dashboard.
 */
export function Checkout() {
  const { items, total, coupon, cafe } = useCart();
  const table = useTable();
  const discount = coupon?.ok ? coupon.discount : 0;
  // This only renders once the cart is open in the browser, so reading localStorage here is safe.
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? "");
  const [phone, setPhone] = useState(() => localStorage.getItem(PHONE_KEY) ?? "");
  const [payment, setPayment] = useState<Payment | null>(null);
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState<{ ref: string; signature: string; link: string; payment: Payment } | null>(null);

  const digits = normalizePhone(phone);
  const fullName = cleanName(name);
  // A new order starts whenever the cart, coupon or table changes after sending.
  const signature = JSON.stringify([items.map((i) => [i.id, i.qty]), coupon?.ok ? coupon.offer.code : null, table]);
  const done = sent?.signature === signature ? sent : null;

  const nameError = tried && !isName(fullName);
  const phoneError = tried && !isPhone(digits);
  const paymentError = tried && !payment;

  const order = () => {
    setTried(true);
    if (!isName(fullName) || !isPhone(digits) || !payment) return;
    localStorage.setItem(NAME_KEY, fullName);
    localStorage.setItem(PHONE_KEY, digits);
    const ref = newRef();
    const couponInfo = coupon?.ok ? { code: coupon.offer.code!, title: coupon.offer.title, discount } : undefined;
    const link = whatsappOrderLink(cafe.phone, cafe.name, items, {
      name: fullName,
      payment,
      ref,
      coupon: couponInfo,
      table,
    });
    // Open WhatsApp straight away (inside the tap, so phones don't block it), then log the order.
    const tab = window.open(link, "_blank");
    if (tab) tab.opener = null;
    else window.location.assign(link);
    setSent({ ref, signature, link, payment });
    getPublicSupabase()
      .rpc("log_order", {
        p_cafe_id: cafe.id,
        p_table_no: table,
        p_items: items.map((i) => ({ id: i.id, qty: i.qty })),
        p_phone: digits,
        p_ref: ref,
        p_name: fullName,
        p_payment: payment,
        p_coupon_code: couponInfo?.code ?? null,
        p_discount: discount,
      })
      .then(({ data, error }) => {
        if (error) return console.warn("Order not logged:", error.message);
        // Remember the order's private review link, so this phone can ask for a rating once it's complete.
        const token = (data as { review_token?: string }[] | null)?.[0]?.review_token;
        if (token) rememberOrder(token, ref);
      });
  };

  if (done) {
    return (
      <div className="mt-4 rounded-2xl border border-veg/40 bg-veg/10 p-4 text-sm">
        <p className="flex items-center gap-2 font-medium text-foam">
          <CheckCircle2 className="h-4 w-4 text-veg" /> Order #{done.ref} is ready in WhatsApp
        </p>
        <p className="mt-1 text-latte/70">
          Tap <strong className="text-foam">Send</strong> in WhatsApp to place it. The cafe will reply there with your
          bill and how long your food will take
          {done.payment === "cash" ? ". Pay in cash at the counter." : "."}
        </p>
        <a
          href={done.link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-[#25D366]/60 py-2.5 text-[#25D366]"
        >
          <WhatsAppIcon className="h-4 w-4" /> Open WhatsApp again
        </a>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      <TextField
        label="Your name"
        value={name}
        onChange={setName}
        placeholder="e.g. Riya Sharma"
        autoComplete="name"
        maxLength={40}
        error={nameError ? "Enter your name so the cafe knows whose order it is." : null}
      />

      <div>
        <label className="block">
          <span className="mb-1.5 block text-xs text-latte/70">Your WhatsApp number</span>
          <div
            className={`flex items-center rounded-full border bg-black/20 focus-within:border-honey ${phoneError ? "border-[#f0a58a]" : "border-latte/20"}`}
          >
            <span className="pl-4 text-sm text-latte/60">+91</span>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={phone}
              // The +91 is already shown in front, so drop a pasted one.
              onChange={(e) => setPhone(e.target.value.replace(/^\s*\+91[\s-]*/, ""))}
              placeholder="98765 43210"
              aria-label="Your WhatsApp number"
              aria-invalid={phoneError}
              className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-sm tracking-wide text-foam placeholder:text-latte/30 focus:outline-none"
            />
          </div>
        </label>
        {phoneError ? (
          <Problem>Enter your 10-digit WhatsApp number so the cafe can send your bill and updates.</Problem>
        ) : (
          <p className="mt-1.5 px-1 text-[11px] text-latte/40">Only the cafe sees it, to send your bill and updates.</p>
        )}
      </div>

      <fieldset>
        <legend className="mb-1.5 text-xs text-latte/70">How will you pay?</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["online", "Pay online", "UPI · GPay, PhonePe", Smartphone],
              ["cash", "Cash", "At the counter", Banknote],
            ] as const
          ).map(([id, label, hint, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPayment(id)}
              aria-pressed={payment === id}
              className={`rounded-2xl border p-3 text-left transition-colors ${
                payment === id
                  ? "border-honey bg-honey/10"
                  : paymentError
                    ? "border-[#f0a58a]/70"
                    : "border-latte/15 hover:border-latte/30"
              }`}
            >
              <Icon className={`h-4 w-4 ${payment === id ? "text-honey" : "text-latte/60"}`} />
              <span className="mt-1.5 block text-sm font-medium text-foam">{label}</span>
              <span className="block text-[11px] text-latte/55">{hint}</span>
            </button>
          ))}
        </div>
        {paymentError && <Problem>Choose how you&apos;ll pay.</Problem>}
      </fieldset>

      {payment === "online" && (
        <UpiPanel
          upiId={cafe.upiId}
          cafeName={cafe.name}
          amount={total}
          note={[cafe.name, table && `Table ${table}`].filter(Boolean).join(" ")}
        />
      )}

      <button
        onClick={order}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] py-3.5 font-medium text-black transition-transform hover:scale-[1.02]"
      >
        <WhatsAppIcon /> Place order · {formatPrice(total)}
      </button>
      <p className="text-center text-xs text-latte/50">
        {payment === "online"
          ? "Pay first, then place your order. The cafe checks the payment and sends your bill."
          : payment === "cash"
            ? `Sends your order${table ? ` for Table ${table}` : ""} to the cafe on WhatsApp. Pay in cash at the counter.`
            : `Sends your order${table ? ` for Table ${table}` : ""} to the cafe on WhatsApp.`}
      </p>
    </div>
  );
}

/** The cafe's UPI QR for this exact amount, plus a button that opens the customer's UPI app. */
function UpiPanel({
  upiId,
  cafeName,
  amount,
  note,
}: {
  upiId: string | null;
  cafeName: string;
  amount: number;
  note: string;
}) {
  const demo = isDemoUpi(upiId);
  const payload = upiQrPayload(upiId, cafeName, amount, note);
  const [qr, setQr] = useState<{ payload: string; svg: string } | null>(null);

  useEffect(() => {
    let live = true;
    QRCode.toString(payload, {
      type: "svg",
      margin: 0,
      errorCorrectionLevel: "M",
      color: { dark: "#1a120bff", light: "#ffffffff" },
    }).then((svg) => live && setQr({ payload, svg }));
    return () => {
      live = false;
    };
  }, [payload]);

  return (
    <div className="rounded-2xl border border-honey/30 bg-black/25 p-4 text-center">
      <p className="text-sm text-foam">
        Pay <strong className="font-display text-xl text-honey">{formatPrice(amount)}</strong> to {cafeName}
      </p>
      <div className="relative mx-auto mt-3 w-44 rounded-xl bg-white p-3">
        {qr?.payload === payload ? (
          // SVG drawn in this browser by the qrcode library from the cafe's UPI details.
          <div dangerouslySetInnerHTML={{ __html: qr.svg }} aria-label="UPI QR code" role="img" />
        ) : (
          <div className="aspect-square" />
        )}
        {demo && (
          <span className="absolute -top-2 -right-2 rounded-full bg-honey px-2 py-0.5 text-[10px] font-bold tracking-wider text-espresso">
            DEMO
          </span>
        )}
      </div>
      {demo ? (
        <p className="mt-3 text-[11px] text-latte/55">
          Demo website: an example QR. No real money is taken; just tap “Place order”.
        </p>
      ) : (
        <>
          <a
            href={upiLink(upiId!, cafeName, amount, note)}
            className="mt-3 flex w-full items-center justify-center rounded-full bg-honey py-2.5 text-sm font-medium text-espresso"
          >
            Open my UPI app
          </a>
          <p className="mt-2 text-[11px] text-latte/55">Scan from another phone, or tap above. UPI ID: {upiId}</p>
        </>
      )}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  maxLength,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete: string;
  maxLength: number;
  error: string | null;
}) {
  return (
    <div>
      <label className="block">
        <span className="mb-1.5 block text-xs text-latte/70">{label}</span>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          aria-invalid={!!error}
          className={`w-full rounded-full border bg-black/20 px-4 py-2.5 text-sm text-foam placeholder:text-latte/30 focus:border-honey focus:outline-none ${error ? "border-[#f0a58a]" : "border-latte/20"}`}
        />
      </label>
      {error && <Problem>{error}</Problem>}
    </div>
  );
}

function Problem({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-1.5 flex items-start gap-1.5 px-1 text-xs text-[#f0a58a]">
      <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" /> {children}
    </p>
  );
}
