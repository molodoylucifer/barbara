import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { guard } from "@/lib/admin-auth";
import { BUCKET, supabaseAdmin } from "@/lib/supabase/server";
import { parseProduct } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const denied = await guard(); if (denied) return denied;
  const { id } = await params;
  const parsed = parseProduct(await req.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { error } = await supabaseAdmin.from("products").update(parsed.data).eq("id", id);
  if (error) {
    const msg = error.code === "23505" ? "Товар с таким slug уже есть" : error.message;
    return NextResponse.json({ error: msg }, { status: 400 });
  }
  revalidatePath("/"); revalidatePath(`/product/${parsed.data.slug}`);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const denied = await guard(); if (denied) return denied;
  const { id } = await params;
  const { data: p } = await supabaseAdmin.from("products").select("images,slug").eq("id", id).maybeSingle();
  // order_items.product_id → set null, история заказов сохраняется (есть снимок названия)
  const { error } = await supabaseAdmin.from("products").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const marker = `/object/public/${BUCKET}/`;
  const paths = (p?.images ?? []).map((u: string) => u.split(marker)[1]).filter(Boolean);
  if (paths.length) await supabaseAdmin.storage.from(BUCKET).remove(paths);
  revalidatePath("/"); if (p) revalidatePath(`/product/${p.slug}`);
  return NextResponse.json({ ok: true });
}
