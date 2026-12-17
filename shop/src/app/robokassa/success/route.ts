import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { readParams, verifySuccess, rkPaymentKey } from "@/lib/robokassa";

export const dynamic = "force-dynamic";

// Success URL: покупатель вернулся после оплаты → показываем страницу заказа (она сама ждёт подтверждения).
async function handle(req: Request) {
  const base = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  const p = await readParams(req);
  const outSum = p.get("OutSum") ?? "", invId = p.get("InvId") ?? "", sig = p.get("SignatureValue") ?? "";
  if (/^\d{1,10}$/.test(invId) && outSum && sig && verifySuccess(outSum, invId, sig)) {
    const { data: o } = await supabaseAdmin.from("orders").select("id").eq("yookassa_payment_id", rkPaymentKey(invId)).maybeSingle();
    if (o) return NextResponse.redirect(`${base}/order/${o.id}`, 303);
  }
  return NextResponse.redirect(`${base}/`, 303);
}
export const GET = handle;
export const POST = handle;
