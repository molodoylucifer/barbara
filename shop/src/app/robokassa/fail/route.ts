import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Fail URL: оплата отменена или не прошла → страница с понятным сообщением
async function handle(req: Request) {
  const base = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  return NextResponse.redirect(`${base}/payment-failed`, 303);
}
export const GET = handle;
export const POST = handle;
