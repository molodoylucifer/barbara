import "server-only";

export type DeliveryMethod = "cdek_pvz" | "courier";
export type DeliveryQuote = {
  cost: number;
  daysMin: number;
  daysMax: number;
  shipDate: string; // ISO: когда отправим
  arriveMin: string; // ISO: доставка не раньше
  arriveMax: string; // ISO: доставка не позже
  source: "cdek" | "fixed";
};

const num = (v: string | undefined, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && v !== undefined && v !== "" ? n : d;
};
// CDEK_TEST=true — тестовый контур СДЭК (api.edu.cdek.ru). Для боевых ключей оставьте пусто/false.
export const cdekBase = () => process.env.CDEK_API_URL || (process.env.CDEK_TEST === "true" ? "https://api.edu.cdek.ru/v2" : "https://api.cdek.ru/v2");
export const cdekEnabled = () => !!(process.env.CDEK_CLIENT_ID && process.env.CDEK_CLIENT_SECRET);

let tokenCache: { value: string; exp: number } | null = null;
export async function cdekToken(): Promise<string> {
  if (tokenCache && tokenCache.exp > Date.now() + 30_000) return tokenCache.value;
  const r = await fetch(`${cdekBase()}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.CDEK_CLIENT_ID!,
      client_secret: process.env.CDEK_CLIENT_SECRET!,
    }),
    signal: AbortSignal.timeout(6000),
  });
  if (!r.ok) throw new Error(`cdek token ${r.status}`);
  const j = await r.json();
  tokenCache = { value: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  return tokenCache.value;
}

export async function cdekGet(path: string, token: string) {
  const r = await fetch(`${cdekBase()}${path}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`cdek ${path} ${r.status}`);
  return r.json();
}
export async function cityCode(name: string, token: string): Promise<number> {
  const j = await cdekGet(`/location/cities?country_codes=RU&size=1&city=${encodeURIComponent(name)}`, token);
  const code = j?.[0]?.code;
  if (!code) throw new Error("city not found");
  return Number(code);
}

async function cdekQuote(method: DeliveryMethod, city: string) {
  const token = await cdekToken();
  const from = process.env.CDEK_FROM_CITY_CODE ? Number(process.env.CDEK_FROM_CITY_CODE) : await cityCode(process.env.CDEK_FROM_CITY || "Москва", token);
  const to = await cityCode(city, token);
  const r = await fetch(`${cdekBase()}/calculator/tariff`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      // 136 — посылка склад→склад (пункт выдачи), 139 — склад→дверь (курьер)
      tariff_code: method === "courier" ? 139 : 136,
      from_location: { code: from },
      to_location: { code: to },
      packages: [{
        weight: num(process.env.DELIVERY_WEIGHT_G, 1000),
        length: num(process.env.DELIVERY_LENGTH_CM, 30),
        width: num(process.env.DELIVERY_WIDTH_CM, 25),
        height: num(process.env.DELIVERY_HEIGHT_CM, 10),
      }],
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`cdek tariff ${r.status}`);
  const j = await r.json();
  const cost = Number(j.total_sum ?? j.delivery_sum);
  if (!Number.isFinite(cost) || cost < 0 || j.errors?.length) throw new Error("cdek tariff bad");
  const daysMin = Number(j.calendar_min ?? j.period_min), daysMax = Number(j.calendar_max ?? j.period_max);
  if (!Number.isFinite(daysMax)) throw new Error("cdek no period");
  const markup = num(process.env.CDEK_MARKUP, 0);
  return { cost: Math.ceil(cost + markup), daysMin: Number.isFinite(daysMin) ? daysMin : daysMax, daysMax };
}

const addDays = (d: Date, n: number) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; };

export async function calcDelivery(method: DeliveryMethod, city: string): Promise<DeliveryQuote> {
  let q: { cost: number; daysMin: number; daysMax: number; source: "cdek" | "fixed" } | null = null;
  if (cdekEnabled() && city.trim()) {
    try { q = { ...(await cdekQuote(method, city.trim())), source: "cdek" }; }
    catch (e) { console.error("cdek calc failed, using fixed", e); }
  }
  if (!q) {
    const courier = method === "courier";
    const min = num(courier ? process.env.DELIVERY_DAYS_COURIER_MIN : process.env.DELIVERY_DAYS_CDEK_MIN, NaN);
    const days = num(courier ? process.env.DELIVERY_DAYS_COURIER : process.env.DELIVERY_DAYS_CDEK, courier ? 3 : 5);
    q = {
      cost: num(courier ? process.env.DELIVERY_COST_COURIER : process.env.DELIVERY_COST_CDEK_PVZ, 0),
      daysMin: Number.isNaN(min) ? days : min, daysMax: Math.max(days, Number.isNaN(min) ? days : min), source: "fixed",
    };
  }
  // отправка: сегодня + дни на сборку, воскресенье пропускаем
  let ship = addDays(new Date(), num(process.env.DELIVERY_HANDLING_DAYS, 1));
  if (ship.getUTCDay() === 0) ship = addDays(ship, 1);
  return {
    ...q,
    shipDate: ship.toISOString(),
    arriveMin: addDays(ship, q.daysMin).toISOString(),
    arriveMax: addDays(ship, q.daysMax).toISOString(),
  };
}

export const isMethod = (m: unknown): m is DeliveryMethod => m === "cdek_pvz" || m === "courier";
