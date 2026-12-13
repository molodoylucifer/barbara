import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { guard } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { parseProduct } from "@/lib/validation";

export async function POST(req: Request) {
  const denied = await guard(); if (denied) return denied;
  const parsed = parseProduct(await req.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { data, error } = await supabaseAdmin.from("products").insert(parsed.data).select("id").single();
  if (error) {
    const msg = error.code === "23505" ? "Товар с таким slug уже есть" : error.message;
    return NextResponse.json({ error: msg }, { status: 400 });
  }
  revalidatePath("/");
  return NextResponse.json({ id: data.id });
}
