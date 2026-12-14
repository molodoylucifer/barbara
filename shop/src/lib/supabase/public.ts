import { createClient } from "@supabase/supabase-js";
import type { Product } from "@/types";

// anon-клиент: читает только активные товары (RLS).
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  { auth: { persistSession: false } }
);

const COLS = "id,slug,name,description,composition,price,images,sizes,is_active,is_featured,sort_order";

export async function getFeaturedProducts(): Promise<Product[]> {
  const { data } = await supabase.from("products").select(COLS).eq("is_active", true)
    .order("is_featured", { ascending: false }).order("sort_order").order("created_at", { ascending: false });
  return (data ?? []) as Product[];
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const { data } = await supabase.from("products").select(COLS).eq("slug", slug).eq("is_active", true).maybeSingle();
  return (data as Product) ?? null;
}
