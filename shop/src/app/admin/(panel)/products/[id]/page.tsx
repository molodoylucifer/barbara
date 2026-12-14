import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/server";
import { ProductForm } from "@/components/admin/ProductForm";
import type { Product } from "@/types";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await supabaseAdmin.from("products").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  return <ProductForm product={data as Product} />;
}
