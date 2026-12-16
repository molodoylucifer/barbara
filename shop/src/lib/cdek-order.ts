import "server-only";
import { cdekBase, cdekToken, cdekGet, cityCode } from "./delivery";

const num = (v: string | undefined, d: number) => (v && Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d);

// Проверка кода ПВЗ на сервере (чтобы покупатель не подставил чужой код). Возвращает адрес или null.
export async function findPvz(code: string, city: string): Promise<string | null> {
  const token = await cdekToken();
  const c = await cityCode(city, token);
  const list = await cdekGet(`/deliverypoints?country_code=RU&city_code=${c}&type=PVZ&code=${encodeURIComponent(code)}`, token);
  const p = Array.isArray(list) ? list[0] : null;
  return p?.location?.address_full ?? p?.location?.address ?? null;
}

// Создаёт заказ в СДЭК (накладную) после оплаты. Оплата уже получена, поэтому наложенного платежа нет.
export async function createCdekOrder(o: any, items: any[]): Promise<{ uuid: string; cdekNumber?: string }> {
  const token = await cdekToken();
  const courier = o.delivery_method === "courier";
  const shipmentPoint = process.env.CDEK_SHIPMENT_POINT;
  if (!shipmentPoint) throw new Error("CDEK_SHIPMENT_POINT не задан");
  const totalWeight = num(process.env.DELIVERY_WEIGHT_G, 1000);
  const itemWeight = Math.max(1, Math.floor(totalWeight / Math.max(1, items.reduce((s, i) => s + i.quantity, 0))));
  const body: any = {
    type: 1,
    number: `BARBARA-${o.number}`,
    tariff_code: courier ? 139 : 136,
    comment: `Заказ №${o.number}`,
    shipment_point: shipmentPoint,
    recipient: { name: o.customer_name, email: o.customer_email, phones: [{ number: `+${o.customer_phone}` }] },
    packages: [{
      number: "1",
      weight: totalWeight,
      length: num(process.env.DELIVERY_LENGTH_CM, 30),
      width: num(process.env.DELIVERY_WIDTH_CM, 25),
      height: num(process.env.DELIVERY_HEIGHT_CM, 10),
      items: items.map((i) => ({
        name: i.product_name, ware_key: String(i.product_id ?? i.id).slice(0, 50),
        payment: { value: 0 }, cost: Number(i.price), weight: itemWeight, amount: i.quantity,
      })),
    }],
  };
  if (courier) body.to_location = { code: await cityCode(o.delivery_city, token), address: o.delivery_address };
  else {
    if (!o.delivery_point_code) throw new Error("у заказа нет кода ПВЗ");
    body.delivery_point = o.delivery_point_code;
  }
  const r = await fetch(`${cdekBase()}/orders`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
  });
  const j = await r.json().catch(() => ({}));
  const uuid = j?.entity?.uuid;
  if (!r.ok || !uuid) throw new Error(`cdek order ${r.status}: ${JSON.stringify(j?.requests?.[0]?.errors ?? j).slice(0, 400)}`);
  // номер накладной появляется через пару секунд — пробуем один раз
  let cdekNumber: string | undefined;
  try {
    await new Promise((res) => setTimeout(res, 2000));
    const info = await cdekGet(`/orders/${uuid}`, token);
    cdekNumber = info?.entity?.cdek_number ? String(info.entity.cdek_number) : undefined;
  } catch {}
  return { uuid, cdekNumber };
}
