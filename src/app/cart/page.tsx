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
        <p className="text-title uppercase font-bold">Пусто</p>
        <Link href="/" className="btn">В каталог</Link>
      </div>
    );
  }
  return (
    <div className="lg:grid lg:grid-cols-2 gap-px bg-black border-b border-black">
      <section className="bg-white divide-y divide-black">
        {items.map((i) => <CartLine key={i.productId + i.size} item={i} />)}
      </section>
      <section className="bg-white"><CheckoutForm /></section>
    </div>
  );
}
