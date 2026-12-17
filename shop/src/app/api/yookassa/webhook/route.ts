import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { getPayment, money } from "@/lib/yookassa";
import { finalizePaidOrder } from "@/lib/after-payment";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body?.event || !body?.object?.id) return NextResponse.json({ error: "bad request" }, { status: 400 });
  if (body.event !== "payment.succeeded") return NextResponse.json({ ok: true, ignored: body.event });

  try {
    // Уведомлению не доверяем: перепроверяем платёж напрямую в API ЮKassa.
    const payment = await getPayment(String(body.object.id));
    if (payment.status !== "succeeded" || !payment.paid) return NextResponse.json({ ok: true, ignored: "not succeeded" });

    const { data: order } = await supabaseAdmin.from("orders").select("*")
      .eq("yookassa_payment_id", payment.id).maybeSingle();
    if (!order) { console.error("webhook: order not found for", payment.id); return NextResponse.json({ ok: true }); }
    if (payment.amount.value !== money(Number(order.total)) || payment.metadata?.order_id !== order.id) {
      console.error("webhook: amount/order mismatch", payment.id);
      return NextResponse.json({ ok: true });
    }

    // pending → paid (один раз), затем СДЭК и Telegram. Ошибка → 500, ЮKassa повторит уведомление.
    await finalizePaidOrder(payment.id, order);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("webhook error", e);
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
