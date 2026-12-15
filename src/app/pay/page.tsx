import { Suspense } from "react";
import type { Metadata } from "next";
import QRCode from "qrcode";
import { getCafeData } from "@/lib/data";
import { isDemoUpi, upiLink, upiQrPayload } from "@/lib/upi";

export const metadata: Metadata = { title: "Pay your bill", robots: { index: false } };

/**
 * The link in the owner's "here's your bill" WhatsApp message: /pay?amount=240&table=5&order=K7Q2M.
 * Shows the amount with a UPI QR code and a button that opens the customer's UPI app.
 */
export default function PayPage({ searchParams }: PageProps<"/pay">) {
  return (
    <main className="grid min-h-svh place-items-center px-6 py-10 text-center">
      <Suspense fallback={<p className="text-latte/60">Loading your bill…</p>}>
        <Bill searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Bill({ searchParams }: { searchParams: PageProps<"/pay">["searchParams"] }) {
  const params = await searchParams;
  const amount = Number(one(params.amount));
  const table = Number(one(params.table));
  const order = one(params.order)?.toUpperCase();
  const { cafe } = await getCafeData();

  const validAmount = Number.isFinite(amount) && amount >= 1 && amount <= 100000;
  if (!validAmount || !cafe.upi_id) {
    return (
      <div className="max-w-sm">
        <h1 className="font-display text-4xl text-foam">Pay at the counter</h1>
        <p className="mt-3 text-latte/70">
          This payment link isn&apos;t complete. Please pay at the counter. Thank you!
        </p>
      </div>
    );
  }

  const rupees = Math.round(amount);
  const validTable = Number.isInteger(table) && table >= 1 && table <= 200 ? table : null;
  const validOrder = order && /^[A-Z0-9]{4,8}$/.test(order) ? order : null;
  const note = [cafe.name, validTable && `Table ${validTable}`, validOrder && `#${validOrder}`]
    .filter(Boolean)
    .join(" ");
  const demo = isDemoUpi(cafe.upi_id);
  const link = upiLink(cafe.upi_id, cafe.name, rupees, note);
  const svg = await QRCode.toString(upiQrPayload(cafe.upi_id, cafe.name, rupees, note), {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#1a120bff", light: "#ffffffff" },
  });

  return (
    <div className="w-full max-w-sm">
      <p className="text-xs tracking-[0.35em] text-honey/80 uppercase">{cafe.name}</p>
      <h1 className="mt-3 font-display text-4xl text-foam">Your bill</h1>
      <p className="mt-1 text-sm text-latte/60">
        {[validTable && `Table ${validTable}`, validOrder && `Order #${validOrder}`].filter(Boolean).join(" · ")}
      </p>
      <p className="mt-4 font-display text-6xl text-foam tabular-nums">₹{rupees.toLocaleString("en-IN")}</p>

      {demo ? (
        <p className="mt-6 rounded-2xl border border-honey/30 bg-honey/10 px-4 py-3 text-sm text-latte/80">
          Demo website: this QR is an example and takes no real payment.
        </p>
      ) : (
        <>
          <a
            href={link}
            className="mt-6 flex w-full items-center justify-center rounded-full bg-honey py-4 text-lg font-medium text-espresso"
          >
            Pay ₹{rupees.toLocaleString("en-IN")} with a UPI app
          </a>
          <p className="mt-2 text-xs text-latte/50">Opens GPay, PhonePe, Paytm or BHIM with the amount filled in.</p>
        </>
      )}

      <div className="mx-auto mt-8 w-60 rounded-2xl bg-white p-5">
        {/* SVG made on the server by the qrcode library from the cafe's own UPI link. */}
        <div dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      <p className="mt-3 text-sm text-latte/70">{demo ? "Demo QR" : "Or scan this QR from another phone"}</p>
      <p className="mt-6 text-xs text-latte/40">
        Paying {cafe.name} · {cafe.upi_id}
      </p>
    </div>
  );
}
