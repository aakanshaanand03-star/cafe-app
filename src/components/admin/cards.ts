import QRCode from "qrcode";

/** Images the owner sends to customers on WhatsApp, drawn in the browser (4:5, the size WhatsApp shows best). */
const W = 1080;
const H = 1350;
const COLOR = {
  espresso: "#160e09",
  roast: "#24170f",
  honey: "#e6ad5c",
  foam: "#f6efe6",
  latte: "#c9b29a",
};
const SERIF = '"Fraunces Variable", Georgia, serif';
const SANS = '"Inter Variable", system-ui, sans-serif';

/** A UPI payment link; any UPI app (GPay, PhonePe, Paytm, BHIM) opens it with the amount filled in. */
export function upiLink(upiId: string, payee: string, amount: number, note: string) {
  const params = new URLSearchParams({ pn: payee, am: amount.toFixed(2), cu: "INR", tn: note });
  return `upi://pay?pa=${upiId}&${params.toString().replace(/\+/g, "%20")}`;
}

async function setup() {
  await Promise.all([
    document.fonts.load(`600 80px ${SERIF}`),
    document.fonts.load(`400 30px ${SANS}`),
    document.fonts.load(`600 30px ${SANS}`),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  return { canvas, ctx };
}

function text(ctx: CanvasRenderingContext2D, value: string, y: number, font: string, color: string, spacing = 0) {
  ctx.font = font;
  ctx.fillStyle = color;
  // Letter spacing is a newer canvas feature; older browsers simply skip it.
  (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${spacing}px`;
  ctx.fillText(value, W / 2, y);
  (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px";
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function toBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't make the image"))), "image/png"),
  );
}

/** The bill: amount, table and a UPI QR code that pays the cafe exactly that amount. */
export async function drawBillCard(o: { cafeName: string; upiId: string; table: number | null; amount: number }) {
  const { canvas, ctx } = await setup();
  ctx.fillStyle = COLOR.espresso;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, 900);
  glow.addColorStop(0, "rgba(230,173,92,0.22)");
  glow.addColorStop(1, "rgba(230,173,92,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  text(ctx, o.cafeName.toUpperCase(), 130, `600 30px ${SANS}`, COLOR.honey, 10);
  text(ctx, "Your bill", 235, `600 84px ${SERIF}`, COLOR.foam);
  if (o.table) text(ctx, `Table ${o.table}`, 300, `400 36px ${SANS}`, COLOR.latte);
  text(ctx, `₹${o.amount.toLocaleString("en-IN")}`, 440, `600 130px ${SERIF}`, COLOR.foam);

  const box = 540;
  const x = (W - box) / 2;
  const y = 510;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(x, y, box, box, 36);
  ctx.fill();
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(
    qr,
    upiLink(o.upiId, o.cafeName, o.amount, o.table ? `${o.cafeName} Table ${o.table}` : o.cafeName),
    { width: box - 70, margin: 0, errorCorrectionLevel: "M", color: { dark: "#1a120bff", light: "#ffffffff" } },
  );
  ctx.drawImage(qr, x + 35, y + 35, box - 70, box - 70);

  text(ctx, "Scan with any UPI app to pay", 1140, `600 38px ${SANS}`, COLOR.foam);
  text(ctx, "GPay  ·  PhonePe  ·  Paytm  ·  BHIM", 1195, `400 30px ${SANS}`, COLOR.latte);
  text(ctx, `Paying ${o.cafeName}  ·  ${o.upiId}`, 1270, `400 26px ${SANS}`, "rgba(201,178,154,0.65)");
  return toBlob(canvas);
}

/** The thank-you poster sent after payment: a cafe photo, a warm note and how to find the cafe again. */
export async function drawThanksPoster(o: {
  cafeName: string;
  photo: string;
  instagram: string | null;
  place: string;
}) {
  const { canvas, ctx } = await setup();
  const img = await loadImage(o.photo);
  const scale = Math.max(W / img.width, H / img.height);
  ctx.drawImage(img, (W - img.width * scale) / 2, (H - img.height * scale) / 2, img.width * scale, img.height * scale);
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, "rgba(22,14,9,0.55)");
  shade.addColorStop(0.3, "rgba(22,14,9,0.1)");
  shade.addColorStop(0.55, "rgba(22,14,9,0.75)");
  shade.addColorStop(1, "rgba(22,14,9,0.97)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  text(ctx, o.cafeName.toUpperCase(), 120, `600 30px ${SANS}`, COLOR.honey, 12);
  text(ctx, "Thank you", 830, `600 150px ${SERIF}`, COLOR.foam);
  text(ctx, "for spending your time with us", 910, `400 52px ${SERIF}`, COLOR.honey);
  text(ctx, "We loved having you here.", 1005, `400 36px ${SANS}`, COLOR.latte);
  text(ctx, "Visit again soon, your corner will be waiting ☕", 1055, `400 36px ${SANS}`, COLOR.latte);
  ctx.fillStyle = COLOR.honey;
  ctx.fillRect(W / 2 - 60, 1115, 120, 3);
  if (o.instagram) text(ctx, `@${o.instagram}`, 1190, `600 32px ${SANS}`, COLOR.foam);
  text(ctx, o.place, o.instagram ? 1240 : 1190, `400 28px ${SANS}`, COLOR.latte);
  return toBlob(canvas);
}
