import { NextResponse } from "next/server";
import { guard } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase/server";

// Сохранить трек-номер. Непустой трек → shipped, пустой → обратно paid.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard(); if (denied) return denied;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const track = typeof body.tracking_number === "string" ? body.tracking_number.trim().slice(0, 100) : "";
  const patch = track
    ? { tracking_number: track, status: "shipped", shipped_at: new Date().toISOString() }
    : { tracking_number: null, status: "paid", shipped_at: null };
  // только оплаченные/отправленные; pending трогать нельзя
  const { data, error } = await supabaseAdmin.from("orders").update(patch).eq("id", id)
    .in("status", ["paid", "shipped"]).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Заказ не найден или не оплачен" }, { status: 404 });
  return NextResponse.json({ ok: true, status: patch.status });
}
