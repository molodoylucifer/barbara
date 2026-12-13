import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/types";

export default async function AdminProducts() {
  const { data } = await supabaseAdmin.from("products").select("*")
    .order("is_active", { ascending: false }).order("sort_order").order("created_at", { ascending: false });
  const products = (data ?? []) as Product[];
  return (
    <div>
      <div className="flex items-center justify-between p-3 md:p-4 border-b border-black">
        <h1 className="label">Товары ({products.length})</h1>
        <Link href="/admin/products/new" className="btn !w-auto h-10">+ Новый товар</Link>
      </div>
      <div className="divide-y divide-black">
        {products.map((p) => (
          <Link key={p.id} href={`/admin/products/${p.id}`}
            className={`flex items-center gap-3 p-3 md:px-4 hover:bg-grey ${p.is_active ? "" : "opacity-50"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.images[0] ? <img src={p.images[0]} alt="" className="w-12 aspect-[3/4] object-cover bg-grey" /> : <div className="w-12 aspect-[3/4] bg-grey" />}
            <div className="flex-1">
              <div className="label">{p.name}</div>
              <div className="text-micro text-black/60">
                {(["S","M","L","XL"] as const).map((s) => `${s}:${p.sizes[s] ?? 0}`).join("  ")}
              </div>
            </div>
            <div className="label text-right">
              {formatPrice(p.price)}
              <div>{p.is_featured && "★ главная "}{!p.is_active && "скрыт"}</div>
            </div>
          </Link>
        ))}
        {!products.length && <p className="p-4 label">Пока пусто</p>}
      </div>
    </div>
  );
}
