import "server-only";
import { createHash } from "crypto";
import type { ReceiptItem } from "./yookassa";

const PAY_URL = "https://auth.robokassa.ru/Merchant/Index.aspx";

// Алгоритм подписи должен совпадать с выбранным в кабинете Робокассы (Технические настройки). По умолчанию SHA256.
const ALGO = (process.env.ROBOKASSA_HASH || "sha256").toLowerCase();
const hash = (s: string) => createHash(ALGO).update(s, "utf8").digest("hex");

export const rkMoney = (n: number) => n.toFixed(2);
export const rkPaymentKey = (invId: number | string) => `robokassa:${invId}`;

export function robokassaConfigured() {
  return !!(process.env.ROBOKASSA_LOGIN && process.env.ROBOKASSA_PASSWORD1 && process.env.ROBOKASSA_PASSWORD2);
}

// Чек 54-ФЗ: ИП на УСН «доходы», без НДС. Суммы позиций в сумме должны давать OutSum.
function buildReceipt(items: ReceiptItem[]) {
  return {
    sno: process.env.ROBOKASSA_SNO || "usn_income",
    items: items.map((i) => ({
      name: i.description.slice(0, 128),
      quantity: i.quantity,
      sum: Math.round(i.unitPrice * i.quantity * 100) / 100,
      payment_method: "full_payment",
      payment_object: i.service ? "service" : "commodity",
      tax: process.env.ROBOKASSA_TAX || "none",
    })),
  };
}

// Ссылка на оплату. InvId — номер заказа (целое число).
export function createRobokassaUrl(args: { invId: number; amount: number; description: string; email: string; items: ReceiptItem[] }) {
  const login = process.env.ROBOKASSA_LOGIN!;
  const outSum = rkMoney(args.amount);
  // В подпись идёт Receipt, один раз закодированный; в URL он кодируется второй раз (URLSearchParams) — так требует Робокасса.
  const receiptEnc = encodeURIComponent(JSON.stringify(buildReceipt(args.items)));
  const sig = hash(`${login}:${outSum}:${args.invId}:${receiptEnc}:${process.env.ROBOKASSA_PASSWORD1}`);
  const p = new URLSearchParams({
    MerchantLogin: login,
    OutSum: outSum,
    InvId: String(args.invId),
    Description: args.description.slice(0, 100),
    Receipt: receiptEnc,
    Email: args.email,
    Culture: "ru",
    SignatureValue: sig,
  });
  if (process.env.ROBOKASSA_TEST === "true") p.set("IsTest", "1");
  return `${PAY_URL}?${p.toString()}`;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// Result URL: подпись OutSum:InvId:Password2
export function verifyResult(outSum: string, invId: string, signature: string) {
  return same(hash(`${outSum}:${invId}:${process.env.ROBOKASSA_PASSWORD2}`), signature);
}
// Success URL: подпись OutSum:InvId:Password1
export function verifySuccess(outSum: string, invId: string, signature: string) {
  return same(hash(`${outSum}:${invId}:${process.env.ROBOKASSA_PASSWORD1}`), signature);
}

// Робокасса шлёт параметры POST-формой или GET-ом (зависит от настроек) — читаем оба варианта.
export async function readParams(req: Request): Promise<URLSearchParams> {
  const url = new URL(req.url);
  if (req.method === "POST") {
    const text = await req.text().catch(() => "");
    const ct = req.headers.get("content-type") || "";
    if (ct.includes("application/x-www-form-urlencoded")) return new URLSearchParams(text);
  }
  return url.searchParams;
}
