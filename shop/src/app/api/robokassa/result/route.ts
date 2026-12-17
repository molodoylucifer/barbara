import { supabaseAdmin } from "@/lib/supabase/server";
import { readParams, verifyResult, rkMoney, rkPaymentKey } from "@/lib/robokassa";
import { finalizePaidOrder } from "@/lib/after-payment";

export const dynamic = "force-dynamic";

const text = (body: string, status = 200) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

async function handle(req: Request) {
  const p = await readParams(req);
  const outSum = p.get("OutSum") ?? "", invId = p.get("InvId") ?? "", sig = p.get("SignatureValue") ?? "";
  if (!outSum || !/^\d{1,10}$/.test(invId) || !sig) return text("bad request", 400);
  if (!verifyResult(outSum, invId, sig)) { console.error("robokassa: bad signature", invId); return text("bad sign", 400); }

  try {
    const key = rkPaymentKey(invId);
    const { data: order } = await supabaseAdmin.from("orders").select("id,total,status").eq("yookassa_payment_id", key).maybeSingle();
    if (!order) { console.error("robokassa: order not found", invId); return text("order not found", 400); }
    if (rkMoney(Number(outSum)) !== rkMoney(Number(order.total))) {
      console.error("robokassa: amount mismatch", invId, outSum, order.total);
      return text("bad amount", 400);
    }
    await finalizePaidOrder(key, order);
    return text(`OK${invId}`);
  } catch (e) {
    console.error("robokassa result error", e);
    return text("internal", 500); // Робокасса повторит уведомление
  }
}

export const GET = handle;
export const POST = handle;
