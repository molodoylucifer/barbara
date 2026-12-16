"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/format";
import { useCart } from "./CartProvider";

type Delivery = "cdek_pvz" | "courier";
type Quote = { cost: number; daysMin: number; daysMax: number; shipDate: string; arriveMin: string; arriveMax: string };
const dm = (iso: string) => new Date(iso).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });

export function CheckoutForm() {
  const { items, total } = useCart();
  const [delivery, setDelivery] = useState<Delivery>("cdek_pvz");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [city, setCity] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [calc, setCalc] = useState(false);
  const [calcErr, setCalcErr] = useState(false);

  // расчёт доставки: при смене города (с паузой) или способа
  useEffect(() => {
    setQuote(null); setCalcErr(false);
    if (city.trim().length < 2) { setCalc(false); return; }
    setCalc(true);
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/delivery", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ method: delivery, city }), signal: ctl.signal });
        if (!r.ok) throw new Error("calc");
        setQuote(await r.json());
        setCalc(false);
      } catch (e) { if ((e as Error).name !== "AbortError") { setCalc(false); setCalcErr(true); } }
    }, 600);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [city, delivery]);
  // пункты выдачи СДЭК (если СДЭК подключён)
  const [points, setPoints] = useState<{ code: string; name: string; address: string }[]>([]);
  const [pvz, setPvz] = useState("");
  useEffect(() => {
    setPoints([]); setPvz("");
    if (delivery !== "cdek_pvz" || city.trim().length < 2) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/delivery/pvz?city=${encodeURIComponent(city.trim())}`, { signal: ctl.signal });
        const j = await r.json();
        setPoints(j.points ?? []);
      } catch {}
    }, 700);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [city, delivery]);
  const grand = total + (quote?.cost ?? 0);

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
          delivery: { method: delivery, city: f.get("city"), address: f.get("address"), pvzCode: delivery === "cdek_pvz" ? pvz : "" },
          consent: f.get("consent") === "on",
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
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
            <input className="field" name="name" placeholder="Имя" required autoComplete="name" />
      <input className="field" name="phone" type="tel" placeholder="☎ +7" required autoComplete="tel" />
      <input className="field" name="email" type="email" placeholder="@" required autoComplete="email" />

            <div className="grid grid-cols-2 gap-px bg-black/20 border border-black/20">
        {([["cdek_pvz", "СДЭК"], ["courier", "Курьер"]] as const).map(([v, l]) => (
          <button key={v} type="button" onClick={() => setDelivery(v)} aria-pressed={delivery === v}
            className={`h-12 font-bold uppercase text-body ${delivery === v ? "bg-black text-white" : "bg-white"}`}>{l}</button>
        ))}
      </div>
      <input className="field" name="city" placeholder="Город" required autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)} onInput={(e) => setCity((e.target as HTMLInputElement).value)} />
      {delivery === "cdek_pvz" && points.length > 0 ? (
        <select className="field" required value={pvz} onChange={(e) => setPvz(e.target.value)}>
          <option value="">Пункт выдачи СДЭК</option>
          {points.map((p) => <option key={p.code} value={p.code}>{p.address}</option>)}
        </select>
      ) : (
        <input className="field" name="address" required autoComplete="street-address"
          placeholder={delivery === "cdek_pvz" ? "Адрес / пункт СДЭК" : "Адрес"} />
      )}

      <div className="space-y-1 pt-3 border-t border-black/20 text-body">
        <div className="flex justify-between"><span>♡ ✈︎</span><span>{calc ? "…" : calcErr ? "⚠︎" : quote ? (quote.cost ? formatPrice(quote.cost) : "0 ₽") : "—"}</span></div>
        {quote && !calc && (<>
          <div className="flex justify-between"><span>→ ◻︎</span><span>{dm(quote.shipDate)}</span></div>
          <div className="flex justify-between"><span>→ ⌂</span><span>{quote.daysMin === quote.daysMax ? dm(quote.arriveMax) : `${dm(quote.arriveMin)} – ${dm(quote.arriveMax)}`} · {quote.daysMin === quote.daysMax ? quote.daysMax : `${quote.daysMin}–${quote.daysMax}`} дн</span></div>
        </>)}
        <div className="flex justify-between pt-1"><span>Σ{quote && !calc ? " ✓" : ""}</span><span className="font-bold">{formatPrice(grand)}</span></div>
      </div>
      <label className="flex items-start gap-2 text-micro">
        <input type="checkbox" name="consent" required className="mt-0.5" />
        <span>Я согласен(на) на обработку персональных данных (<Link href="/privacy" target="_blank" className="underline">политика</Link>) и принимаю <Link href="/offer" target="_blank" className="underline">оферту</Link></span>
      </label>
      {error && <p className="text-body border border-black p-2">{error}</p>}
      <button aria-label="Оплатить" className="btn" disabled={busy || calc || items.length === 0}>{busy ? "…" : `→ ${formatPrice(grand)}`}</button>
      <p className="text-micro text-black/50 text-center">💳 ЮKassa</p>
    </form>
  );
}
