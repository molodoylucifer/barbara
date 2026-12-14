import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { getPayment, money } from "@/lib/yookassa";
import { sendOrderMessage } from "@/lib/telegram";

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

    // pending → paid (атомарно, один раз). Вернёт id только при реальном переходе.
    const { data: paidId, error } = await supabaseAdmin.rpc("mark_order_paid", { p_payment_id: payment.id });
    if (error) throw error;   // 500 → ЮKassa повторит уведомление

    if (paidId) {
      const { data: items } = await supabaseAdmin.from("order_items").select("*").eq("order_id", order.id);
      // Telegram — ТОЛЬКО здесь, после подтверждённой оплаты.
      try { await sendOrderMessage(order, items ?? []); }
      catch (e) { console.error("telegram failed (заказ оплачен, смотрите админку)", e); }
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("webhook error", e);
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
