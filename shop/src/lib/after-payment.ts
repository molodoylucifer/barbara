import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { sendOrderMessage } from "@/lib/telegram";
import { cdekEnabled } from "@/lib/delivery";
import { createCdekOrder } from "@/lib/cdek-order";

// Общая часть для любого платёжного провайдера: pending → paid (один раз), затем СДЭК и Telegram.
// Бросает ошибку, если не удалось пометить заказ оплаченным (провайдер тогда повторит уведомление).
export async function finalizePaidOrder(paymentKey: string, order: { id: string }) {
  const { data: paidId, error } = await supabaseAdmin.rpc("mark_order_paid", { p_payment_id: paymentKey });
  if (error) throw error;
  if (!paidId) return; // уже обработан раньше

  const { data: full } = await supabaseAdmin.from("orders").select("*").eq("id", order.id).single();
  const { data: items } = await supabaseAdmin.from("order_items").select("*").eq("order_id", order.id);
  const o = full ?? order;

  let cdekNote = "";
  if (cdekEnabled() && process.env.CDEK_SHIPMENT_POINT) {
    try {
      const c = await createCdekOrder(o, items ?? []);
      await supabaseAdmin.from("orders").update({ cdek_order_uuid: c.uuid, cdek_number: c.cdekNumber ?? null }).eq("id", order.id);
      cdekNote = c.cdekNumber ? `📦 СДЭК: накладная ${c.cdekNumber}` : `📦 СДЭК: заказ создан (${c.uuid})`;
    } catch (e) {
      console.error("cdek order failed", e);
      cdekNote = `⚠️ СДЭК: заказ НЕ создан автоматически, оформите вручную в личном кабинете (${e instanceof Error ? e.message.slice(0, 200) : "ошибка"})`;
    }
  }
  try { await sendOrderMessage(o, items ?? [], cdekNote); }
  catch (e) { console.error("telegram failed (заказ оплачен, смотрите админку)", e); }
}
