import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import { TrackingForm } from "@/components/admin/TrackingForm";

export const dynamic = "force-dynamic";

const FILTERS = [["all", "Все"], ["paid", "Новые"], ["shipped", "Отправленные"]] as const;
const DELIVERY: Record<string, string> = { cdek_pvz: "СДЭК ПВЗ", courier: "Курьер" };

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const filter = status === "paid" || status === "shipped" ? status : "all";

  // Показываем только оплаченные: pending-заказы в списке не нужны.
  let q = supabaseAdmin.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(200);
  q = filter === "all" ? q.in("status", ["paid", "shipped"]) : q.eq("status", filter);
  const { data: orders } = await q;

  return (
    <div>
      <div className="flex border-b border-black">
        {FILTERS.map(([k, l]) => (
          <Link key={k} href={k === "all" ? "/admin/orders" : `/admin/orders?status=${k}`}
            className={`label px-4 h-10 flex items-center border-r border-black ${filter === k ? "bg-black text-white" : ""}`}>{l}</Link>
        ))}
      </div>
      <div className="divide-y divide-black">
        {(orders ?? []).map((o: any) => (
          <article key={o.id} className="p-3 md:p-4 grid md:grid-cols-[1fr_1fr_280px] gap-4">
            <div>
              <div className="font-bold">№{o.number} <span className={`label px-1.5 py-0.5 ml-2 ${o.status === "shipped" ? "bg-black text-white" : "border border-black"}`}>
                {o.status === "shipped" ? "Отправлен" : "Новый"}</span></div>
              <div className="text-micro text-black/60">{new Date(o.paid_at ?? o.created_at).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })} МСК</div>
              <ul className="mt-2 text-body">
                {o.order_items.map((i: any) => <li key={i.id}>{i.product_name} / {i.size} × {i.quantity}</li>)}
              </ul>
              <div className="mt-2 font-bold">{formatPrice(o.total)}</div>
            </div>
            <div className="text-body space-y-0.5">
              <div className="font-bold">{o.customer_name}</div>
              <a href={`tel:${o.customer_phone}`} className="underline">{o.customer_phone}</a>
              <div>{o.customer_email}</div>
              <div className="pt-1">{DELIVERY[o.delivery_method]}: {o.delivery_city}, {o.delivery_address}</div>
            </div>
            <TrackingForm orderId={o.id} initial={o.tracking_number} />
          </article>
        ))}
        {!orders?.length && <p className="p-4 label">Заказов нет</p>}
      </div>
    </div>
  );
}
