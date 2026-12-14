import { NextResponse } from "next/server";
import { calcDelivery, isMethod } from "@/lib/delivery";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const city = typeof b?.city === "string" ? b.city.trim().slice(0, 100) : "";
  if (!isMethod(b?.method)) return NextResponse.json({ error: "method" }, { status: 400 });
  return NextResponse.json(await calcDelivery(b.method, city));
}
