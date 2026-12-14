"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";

export function Header() {
  const { count, ready } = useCart();
  return (
    <header className="sticky top-0 z-10 bg-white">
      <div className="flex h-12 items-center justify-between px-3 md:px-4">
        <Link href="/" className="font-bold uppercase text-body tracking-tight">SHOP</Link>
        <Link href="/cart" aria-label="Корзина" className="flex items-center gap-1.5 text-body">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
            <path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
          {ready && count > 0 && <span>{count}</span>}
        </Link>
      </div>
    </header>
  );
}
