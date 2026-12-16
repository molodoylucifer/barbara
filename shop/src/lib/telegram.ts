import "server-only";
import { formatPrice } from "./format";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const DELIVERY: Record<string, string> = { cdek_pvz: "СДЭК ПВЗ", courier: "Курьер" };

export async function sendOrderMessage(o: any, items: any[], extra = "") {
  const text = [
    `🧾 <b>Оплачен заказ №${o.number}</b>`,
    "",
    ...items.map((i) => `• ${esc(i.product_name)} × <b>${i.quantity}</b> (${formatPrice(i.price)})`),
    "",
    `💰 Сумма: <b>${formatPrice(Number(o.total))}</b>` + (Number(o.delivery_cost) ? ` (вкл. доставку ${formatPrice(Number(o.delivery_cost))})` : ""),
    "",
    `👤 ${esc(o.customer_name)}`,
    `📞 ${esc(o.customer_phone)}`,
    `✉️ ${esc(o.customer_email)}`,
    `🚚 ${DELIVERY[o.delivery_method] ?? o.delivery_method}: ${esc(o.delivery_city)}, ${esc(o.delivery_address)}`,
    ...(extra ? ["", esc(extra)] : []),
  ].join("\n");

  const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  if (!res.ok) throw new Error(`Telegram ${res.status}: ${await res.text()}`);
}
