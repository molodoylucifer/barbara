import { NextResponse, type NextRequest } from "next/server";

const COOKIE = "geo_bypass";

async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function middleware(req: NextRequest) {
  if (process.env.GEO_BLOCK_ENABLED !== "true") return NextResponse.next();

  const secret = process.env.GEO_BYPASS_SECRET;
  const token = secret ? await sha256("geo-bypass:" + secret) : null;

  // ?unlock=SECRET → cookie на 24 ч + редирект на чистый URL
  const unlock = req.nextUrl.searchParams.get("unlock");
  if (unlock !== null) {
    const clean = req.nextUrl.clone();
    clean.searchParams.delete("unlock");
    const res = NextResponse.redirect(clean);
    if (secret && token && (await sha256("geo-bypass:" + unlock)) === token) {
      res.cookies.set(COOKIE, token, {
        httpOnly: true, secure: process.env.NODE_ENV === "production",
        sameSite: "lax", path: "/", maxAge: 60 * 60 * 24,
      });
    }
    return res;
  }

  if (token && req.cookies.get(COOKIE)?.value === token) return NextResponse.next();

  const country = (
    req.headers.get(process.env.GEO_COUNTRY_HEADER || "cf-ipcountry") ??
    req.headers.get("x-vercel-ip-country") ?? ""
  ).toUpperCase();
  if (country === "RU") return NextResponse.next();

  // Админка (защищена паролем) и юридические страницы доступны из любой страны
  const path = req.nextUrl.pathname;
  if (path.startsWith("/admin") || path.startsWith("/api/admin") ||
      ["/privacy", "/offer", "/delivery-returns", "/contacts"].includes(path)) return NextResponse.next();

  // не РФ (или страна неизвестна) → заглушка со статусом 403
  return NextResponse.rewrite(new URL("/blocked", req.url), { status: 403 });
}

export const config = {
  // Исключены: webhook ЮKassa, Result/Success/Fail Робокассы, /_next, favicon и любые статические файлы (с расширением)
  matcher: ["/((?!api/yookassa/webhook|api/robokassa/|robokassa/|_next/|favicon.ico|.*\\..*).*)"],
};
