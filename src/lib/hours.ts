/** Opening-hours helpers. Times are interpreted in India Standard Time. */

function toMinutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function formatTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}${m ? `:${String(m).padStart(2, "0")}` : ""} ${suffix}`;
}

export function isOpenNow(opensAt: string, closesAt: string, now = new Date()) {
  const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const mins = ist.getHours() * 60 + ist.getMinutes();
  const open = toMinutes(opensAt);
  const close = toMinutes(closesAt);
  return close > open ? mins >= open && mins < close : mins >= open || mins < close;
}
