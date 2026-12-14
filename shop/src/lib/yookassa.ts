import "server-only";

const API = "https://api.yookassa.ru/v3";
const auth = () =>
  "Basic " + Buffer.from(`${process.env.YOOKASSA_SHOP_ID}:${process.env.YOOKASSA_SECRET_KEY}`).toString("base64");

export type YkPayment = {
  id: string;
  status: "pending" | "waiting_for_capture" | "succeeded" | "canceled";
  paid: boolean;
  amount: { value: string; currency: string };
  metadata?: Record<string, string>;
  confirmation?: { type: string; confirmation_url?: string };
};

export type ReceiptItem = { description: string; quantity: number; unitPrice: number; service?: boolean };

export const money = (n: number) => n.toFixed(2);

export async function createPayment(args: {
  orderId: string; orderNumber: number; amount: number; returnUrl: string;
  customer: { name: string; email: string; phone: string }; items: ReceiptItem[];
}): Promise<YkPayment> {
  const vat = Number(process.env.YOOKASSA_VAT_CODE || 1);
  const body = {
    amount: { value: money(args.amount), currency: "RUB" },
    capture: true,
    confirmation: { type: "redirect", return_url: args.returnUrl },
    description: `Заказ №${args.orderNumber}`,
    metadata: { order_id: args.orderId },
    receipt: {
      customer: { full_name: args.customer.name, email: args.customer.email, phone: args.customer.phone },
      tax_system_code: Number(process.env.YOOKASSA_TAX_SYSTEM_CODE || 2),
      items: args.items.map((i) => ({
        description: i.description.slice(0, 128),
        quantity: i.quantity,
        amount: { value: money(i.unitPrice), currency: "RUB" },
        vat_code: vat,
        payment_mode: "full_payment",
        payment_subject: i.service ? "service" : "commodity",
      })),
    },
  };
  const res = await fetch(`${API}/payments`, {
    method: "POST",
    headers: { Authorization: auth(), "Content-Type": "application/json", "Idempotence-Key": args.orderId },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`YooKassa ${res.status}: ${await res.text()}`);
  return res.json();
}

export async function getPayment(id: string): Promise<YkPayment> {
  const res = await fetch(`${API}/payments/${encodeURIComponent(id)}`, {
    headers: { Authorization: auth() }, cache: "no-store",
  });
  if (!res.ok) throw new Error(`YooKassa GET ${res.status}`);
  return res.json();
}
