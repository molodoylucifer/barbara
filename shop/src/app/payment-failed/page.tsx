import Link from "next/link";

export const metadata = { robots: { index: false } };

export default function PaymentFailed() {
  return (
    <div className="p-4 max-w-md space-y-4">
      <h1 className="text-[24px] font-bold">Оплата не прошла</h1>
      <p className="text-micro text-black/60">
        Деньги не списаны, заказ не оформлен. Вернитесь в корзину и попробуйте ещё раз.
      </p>
      <Link href="/cart" className="btn">Вернуться в корзину</Link>
    </div>
  );
}
