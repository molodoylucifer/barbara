"use client";
import Link from "next/link";
import { CartLine } from "@/components/CartLine";
import { CheckoutForm } from "@/components/CheckoutForm";
import { useCart } from "@/components/CartProvider";

export default function CartPage() {
  const { items, ready } = useCart();
  if (!ready) return null;
  if (!items.length) {
    return (
      <div className="p-4 space-y-4 max-w-sm">
        <p className="text-body">Корзина пуста</p>
        <Link href="/" className="btn">Вернуться к фото</Link>
      </div>
    );
  }
  return (
    <div className="lg:grid lg:grid-cols-2 gap-4 px-2 md:px-4">
      <section className="divide-y divide-black/10">
        {items.map((i) => <CartLine key={i.productId} item={i} />)}
      </section>
      <section><CheckoutForm /></section>
    </div>
  );
}
