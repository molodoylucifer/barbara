import { notFound } from "next/navigation";
import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/server";
import { OrderStatusWatcher } from "@/components/OrderStatusWatcher";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: o } = await supabaseAdmin.from("orders").select("number,status").eq("id", id).maybeSingle();
  if (!o) notFound();
  const paid = o.status !== "pending";
  return (
    <div className="p-4 max-w-md space-y-4">
      <p className="text-micro text-black/60">Заказ №{o.number}</p>
      <h1 className="text-[24px] font-bold">{paid ? "Оплачено" : "Ожидаем оплату"}</h1>
      <p>{paid ? "Спасибо! Чек придёт на email, мы свяжемся с вами по поводу отправки." : "Если вы уже оплатили, статус обновится через несколько секунд."}</p>
      <OrderStatusWatcher paid={paid} />
      <Link href="/" className="btn">В каталог</Link>
    </div>
  );
}
