"use client";
import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { useCart } from "./CartProvider";

type Delivery = "cdek_pvz" | "courier";

export function CheckoutForm() {
  const { items, total } = useCart();
  const [delivery, setDelivery] = useState<Delivery>("cdek_pvz");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(null);
    const f = new FormData(e.currentTarget);
    try {
      // Эндпоинт /api/orders появится на Шаге 4: создаст заказ pending и платёж ЮKassa.
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: { name: f.get("name"), phone: f.get("phone"), email: f.get("email") },
          delivery: { method: delivery, city: f.get("city"), address: f.get("address") },
          items: items.map((i) => ({ productId: i.productId, size: i.size, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.confirmation_url) throw new Error(data.error || "Не удалось создать заказ");
      window.location.href = data.confirmation_url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 p-3 bg-white">
      <div className="label">Контакты</div>
      <input className="field" name="name" placeholder="ФИО" required autoComplete="name" />
      <input className="field" name="phone" type="tel" placeholder="Телефон" required autoComplete="tel" />
      <input className="field" name="email" type="email" placeholder="Email (для чека)" required autoComplete="email" />

      <div className="label pt-3">Доставка</div>
      <div className="grid grid-cols-2 gap-px bg-black border border-black">
        {([["cdek_pvz", "СДЭК ПВЗ"], ["courier", "Курьер"]] as const).map(([v, l]) => (
          <button key={v} type="button" onClick={() => setDelivery(v)} aria-pressed={delivery === v}
            className={`h-12 font-bold uppercase text-body ${delivery === v ? "bg-black text-white" : "bg-white"}`}>{l}</button>
        ))}
      </div>
      <input className="field" name="city" placeholder="Город" required autoComplete="address-level2" />
      <input className="field" name="address" required autoComplete="street-address"
        placeholder={delivery === "cdek_pvz" ? "Адрес или код пункта выдачи СДЭК" : "Улица, дом, квартира"} />

      <div className="flex justify-between pt-3 border-t border-black">
        <span className="label">Итого</span><span className="font-bold">{formatPrice(total)}</span>
      </div>
      {error && <p className="label bg-black text-white p-2">{error}</p>}
      <button className="btn" disabled={busy || items.length === 0}>{busy ? "Переходим к оплате…" : "Оплатить картой"}</button>
      <p className="text-micro text-black/60">Нажимая кнопку, вы соглашаетесь с условиями заказа. Чек придёт на email.</p>
    </form>
  );
}
