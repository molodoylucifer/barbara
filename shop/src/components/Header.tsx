"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";

export function Header() {
  const { count, ready } = useCart();
  return (
    <header className="sticky top-0 z-10 bg-white">
      <div className="flex h-12 items-center justify-between px-3 md:px-4">
        <Link href="/" className="font-bold uppercase text-body tracking-tight">SHOP</Link>
        <Link href="/cart" className="text-body">Корзина{ready && count > 0 ? ` (${count})` : ""}</Link>
      </div>
    </header>
  );
}
