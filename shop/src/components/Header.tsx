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
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5.5 8.5h13a1 1 0 0 1 1 1.1l-.9 9.4a1.5 1.5 0 0 1-1.5 1.4H6.9a1.5 1.5 0 0 1-1.5-1.4l-.9-9.4a1 1 0 0 1 1-1.1Z" />
            <path d="M8.5 8.5V7a3.5 3.5 0 0 1 7 0v1.5" />
            <path d="M12 17.2s-3-1.9-3-4a1.7 1.7 0 0 1 3-1 1.7 1.7 0 0 1 3 1c0 2.1-3 4-3 4Z" fill="currentColor" stroke="none" />
          </svg>
          {ready && count > 0 && <span>{count}</span>}
        </Link>
      </div>
    </header>
  );
}
