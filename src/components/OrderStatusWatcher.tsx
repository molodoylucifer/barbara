"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";

export function OrderStatusWatcher({ paid }: { paid: boolean }) {
  const router = useRouter();
  const { clear, ready } = useCart();
  useEffect(() => {
    if (paid) { if (ready) clear(); return; }
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [paid, ready, clear, router]);
  return null;
}
