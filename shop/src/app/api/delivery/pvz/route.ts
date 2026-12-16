import { NextResponse } from "next/server";
import { cdekEnabled, cdekToken, cdekGet, cityCode } from "@/lib/delivery";

// Список пунктов выдачи СДЭК в городе. Если СДЭК не подключён — enabled:false (покупатель вводит адрес текстом).
export async function GET(req: Request) {
  const city = (new URL(req.url).searchParams.get("city") ?? "").trim().slice(0, 100);
  if (!cdekEnabled()) return NextResponse.json({ enabled: false, points: [] });
  if (city.length < 2) return NextResponse.json({ enabled: true, points: [] });
  try {
    const token = await cdekToken();
    const code = await cityCode(city, token);
    const list = await cdekGet(`/deliverypoints?country_code=RU&city_code=${code}&type=PVZ&size=500`, token);
    const points = (Array.isArray(list) ? list : []).map((p: any) => ({
      code: String(p.code),
      name: String(p.name ?? ""),
      address: String(p.location?.address_full ?? p.location?.address ?? ""),
      workTime: String(p.work_time ?? ""),
    })).filter((p: any) => p.code && p.address);
    return NextResponse.json({ enabled: true, points });
  } catch (e) {
    console.error("cdek pvz failed", e);
    return NextResponse.json({ enabled: false, points: [] });
  }
}
