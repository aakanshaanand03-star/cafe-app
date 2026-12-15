/** A UPI payment link; any UPI app (GPay, PhonePe, Paytm, BHIM) opens it with the amount filled in. */
export function upiLink(upiId: string, payee: string, amount: number, note: string) {
  const params = new URLSearchParams({ pn: payee, am: amount.toFixed(2), cu: "INR", tn: note });
  return `upi://pay?pa=${upiId}&${params.toString().replace(/\+/g, "%20")}`;
}

/**
 * The demo website uses a made-up UPI ID (anything with "demo" in it). Its QR must never be payable,
 * in case a made-up ID happens to belong to a real person, so it carries a plain message instead.
 */
export const isDemoUpi = (upiId: string | null | undefined) => !upiId || /demo/i.test(upiId);

/** What a payment QR code holds: the real UPI link, or a harmless note while the cafe uses a demo ID. */
export function upiQrPayload(upiId: string | null, payee: string, amount: number, note: string) {
  if (!upiId || isDemoUpi(upiId)) return `DEMO QR - ${payee} - Rs ${Math.round(amount)} - not a real payment`;
  return upiLink(upiId, payee, amount, note);
}
