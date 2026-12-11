import { NextResponse, type NextRequest } from "next/server";

/**
 * Private demo gate.
 *
 * Only people who were sent the private link (…/?access=CODE) can open the site. The first visit
 * with the code stores a cookie on that phone or laptop, so they can keep browsing (and come back
 * later) without the code in the address bar. Everyone else gets a "Private demo" page.
 *
 * Switched on by SITE_PRIVATE=on. The code lives in the DEMO_ACCESS_CODE environment variable.
 * Changing it (and redeploying) locks out everyone who used the old link.
 */

const COOKIE = "bb_access";
const PARAM = "access";
const COOKIE_DAYS = 60;

// The lock is on only while SITE_PRIVATE is "on"; otherwise the site is public for everyone.
const PRIVATE = process.env.SITE_PRIVATE?.trim().toLowerCase() === "on";
const CODE = process.env.DEMO_ACCESS_CODE?.trim() || null;
// When private but no code is set, the site stays open while developing, and fully locked in production.
const OPEN = !PRIVATE || (!CODE && process.env.NODE_ENV !== "production");

let tokenPromise: Promise<string> | null = null;
/** The cookie holds a hash of the code, never the code itself. */
function expectedToken() {
  tokenPromise ??= crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(`brew-and-bloom-demo:${CODE}`))
    .then((buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join(""));
  return tokenPromise;
}

/** Compares without stopping at the first difference, so timing reveals nothing. */
function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export async function proxy(request: NextRequest) {
  if (OPEN) return NextResponse.next();

  const url = request.nextUrl;
  const given = url.searchParams.get(PARAM);

  if (CODE && given !== null) {
    if (safeEqual(given.trim().toUpperCase(), CODE.toUpperCase())) {
      // Right code: remember this device, then show the same page without the code in the address bar.
      const clean = url.clone();
      clean.searchParams.delete(PARAM);
      const response = NextResponse.redirect(clean, 303);
      response.cookies.set(COOKIE, await expectedToken(), {
        httpOnly: true,
        secure: url.protocol === "https:",
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_DAYS * 24 * 60 * 60,
      });
      response.headers.set("Cache-Control", "no-store");
      return response;
    }
    return gate(true);
  }

  const cookie = request.cookies.get(COOKIE)?.value;
  if (CODE && cookie && safeEqual(cookie, await expectedToken())) {
    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  return gate(false);
}

function gate(wrongCode: boolean) {
  return new NextResponse(gatePage(wrongCode), {
    status: 401,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
    },
  });
}

function gatePage(wrongCode: boolean) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Private demo</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#1a120b;color:#f5e9dc;
    font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  main{width:100%;max-width:380px;text-align:center}
  .lock{width:56px;height:56px;margin:0 auto 20px;border-radius:50%;display:grid;place-items:center;
    background:rgba(232,169,79,.12);color:#e8a94f}
  h1{margin:0 0 8px;font:600 28px/1.2 Georgia,"Times New Roman",serif}
  p{margin:0 0 24px;color:rgba(245,233,220,.7);line-height:1.5}
  form{display:flex;gap:8px}
  input{flex:1;min-width:0;padding:12px 16px;border-radius:999px;border:1px solid rgba(245,233,220,.2);
    background:rgba(245,233,220,.05);color:inherit;font-size:16px;letter-spacing:.08em;text-transform:uppercase}
  input:focus{outline:2px solid #e8a94f;outline-offset:2px}
  button{padding:12px 20px;border:0;border-radius:999px;background:#e8a94f;color:#1a120b;font-weight:600;font-size:15px;cursor:pointer}
  .err{margin:12px 0 0;color:#f0a58a;font-size:14px}
</style>
</head>
<body>
<main>
  <div class="lock" aria-hidden="true">
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
  </div>
  <h1>Private demo</h1>
  <p>This website is shared by invitation only. Open the link you were sent, or enter your access code.</p>
  <form method="get" action="/">
    <input name="${PARAM}" aria-label="Access code" placeholder="Access code" autocomplete="off" autocapitalize="characters" spellcheck="false" required>
    <button type="submit">Enter</button>
  </form>
  ${wrongCode ? '<p class="err" role="alert">That code didn’t work. Please check the link you were sent.</p>' : ""}
</main>
</body>
</html>`;
}

export const config = {
  // Everything is behind the gate except the build's own hashed JS/CSS files and the tab icon.
  matcher: ["/((?!_next/static|favicon\\.ico).*)"],
};
