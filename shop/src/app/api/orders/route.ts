import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { createPayment, type ReceiptItem } from "@/lib/yookassa";
import { createRobokassaUrl, robokassaConfigured, rkPaymentKey } from "@/lib/robokassa";
import { calcDelivery, isMethod, cdekEnabled } from "@/lib/delivery";
import { findPvz } from "@/lib/cdek-order";
import { pickSize, totalStock, type Size } from "@/types";

// Телефон → формат ЮKassa 79XXXXXXXXX
function normalizePhone(raw: string) {
  const d = raw.replace(/\D/g, "");
  if (d.length === 11 && (d[0] === "7" || d[0] === "8")) return "7" + d.slice(1);
  if (d.length === 10) return "7" + d;
  return null;
}
const s = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const name = s(b?.customer?.name), email = s(b?.customer?.email), phone = normalizePhone(s(b?.customer?.phone, 30));
  const method = b?.delivery?.method, city = s(b?.delivery?.city, 100);
  let address = s(b?.delivery?.address, 300);
  const pvzCode = s(b?.delivery?.pvzCode, 50);
  const rawItems: any[] = Array.isArray(b?.items) ? b.items : [];

  if (b?.consent !== true) return NextResponse.json({ error: "Нужно согласие на обработку данных и оферту" }, { status: 400 });
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !phone) return NextResponse.json({ error: "Проверьте ФИО, телефон и email" }, { status: 400 });
  if (!isMethod(method) || !city || (!address && !pvzCode)) return NextResponse.json({ error: "Укажите доставку, город и адрес" }, { status: 400 });
  // Пункт выдачи СДЭК: код проверяем у СДЭК, адрес берём оттуда же
  let deliveryPointCode: string | null = null;
  if (method === "cdek_pvz" && pvzCode && cdekEnabled()) {
    const pvzAddr = await findPvz(pvzCode, city).catch(() => null);
    if (!pvzAddr) return NextResponse.json({ error: "Выберите пункт выдачи из списка" }, { status: 400 });
    deliveryPointCode = pvzCode; address = `${pvzCode}: ${pvzAddr}`;
  }
  if (!address) return NextResponse.json({ error: "Укажите адрес" }, { status: 400 });
  if (!rawItems.length || rawItems.length > 20) return NextResponse.json({ error: "Корзина пуста" }, { status: 400 });

  // Цены и остатки берём ТОЛЬКО из базы
  const ids = [...new Set(rawItems.map((i) => String(i.productId)))];
  const { data: products } = await supabaseAdmin.from("products").select("id,name,price,sizes,is_active").in("id", ids);
  const byId = new Map((products ?? []).map((p) => [p.id, p]));

  const lines: { productId: string; name: string; size: Size; quantity: number; price: number }[] = [];
  for (const i of rawItems) {
    const p = byId.get(String(i.productId));
    const qty = Number(i.quantity);
    if (!p || !p.is_active || !Number.isInteger(qty) || qty < 1 || qty > 10)
      return NextResponse.json({ error: "Некоторые товары недоступны, обновите корзину" }, { status: 400 });
    // Размер покупателю не показываем: берём тот, где больше остаток (из него база спишет товар).
    const size = pickSize(p.sizes);
    if ((p.sizes?.[size] ?? 0) < qty)
      return NextResponse.json({ error: `«${p.name}»: доступно ${totalStock(p.sizes)} шт.` }, { status: 409 });
    lines.push({ productId: p.id, name: p.name, size, quantity: qty, price: Number(p.price) });
  }

  // Стоимость доставки считаем на сервере (СДЭК или фиксированная), цену из браузера не берём
  const deliveryCost = (await calcDelivery(method, city)).cost;
  const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0) + deliveryCost;
  if (total <= 0) return NextResponse.json({ error: "Некорректная сумма" }, { status: 400 });

  // 1) заказ pending
  const { data: order, error } = await supabaseAdmin.from("orders").insert({
    status: "pending", customer_name: name, customer_phone: phone, customer_email: email,
    delivery_method: method, delivery_city: city, delivery_address: address,
    delivery_cost: deliveryCost, total, ...(deliveryPointCode ? { delivery_point_code: deliveryPointCode } : {}),
  }).select("id,number").single();
  if (error || !order) { console.error(error); return NextResponse.json({ error: "Не удалось создать заказ" }, { status: 500 }); }

  const { error: itemsErr } = await supabaseAdmin.from("order_items").insert(
    lines.map((l) => ({ order_id: order.id, product_id: l.productId, product_name: l.name, size: l.size, quantity: l.quantity, price: l.price })));
  if (itemsErr) {
    console.error(itemsErr); await supabaseAdmin.from("orders").delete().eq("id", order.id);
    return NextResponse.json({ error: "Не удалось создать заказ" }, { status: 500 });
  }

  // 2) платёж ЮKassa с чеком 54-ФЗ
  const receipt: ReceiptItem[] = lines.map((l) => ({ description: l.name, quantity: l.quantity, unitPrice: l.price }));
  if (deliveryCost > 0) receipt.push({ description: "Доставка", quantity: 1, unitPrice: deliveryCost, service: true });

  try {
    // Провайдер оплаты: PAYMENT_PROVIDER=robokassa | yookassa (по умолчанию yookassa)
    if (process.env.PAYMENT_PROVIDER === "robokassa") {
      if (!robokassaConfigured()) throw new Error("Robokassa не настроена (ROBOKASSA_LOGIN/PASSWORD1/PASSWORD2)");
      // InvId = номер заказа; ключ платежа храним в том же поле, что и id платежа ЮKassa (миграция не нужна)
      await supabaseAdmin.from("orders").update({ yookassa_payment_id: rkPaymentKey(order.number) }).eq("id", order.id);
      const url = createRobokassaUrl({ invId: order.number, amount: total, description: `Заказ №${order.number}`, email, items: receipt });
      return NextResponse.json({ confirmation_url: url, order_id: order.id });
    }
    const payment = await createPayment({
      orderId: order.id, orderNumber: order.number, amount: total,
      returnUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/order/${order.id}`,
      customer: { name, email, phone }, items: receipt,
    });
    const url = payment.confirmation?.confirmation_url;
    if (!url) throw new Error("no confirmation_url");
    await supabaseAdmin.from("orders").update({ yookassa_payment_id: payment.id }).eq("id", order.id);
    return NextResponse.json({ confirmation_url: url, order_id: order.id });
  } catch (e) {
    console.error("payment create failed", e);
    await supabaseAdmin.from("orders").delete().eq("id", order.id);
    return NextResponse.json({ error: "Не удалось создать платёж, попробуйте позже" }, { status: 502 });
  }
}
