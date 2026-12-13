"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CartItem } from "@/types";

type Ctx = {
  items: CartItem[];
  count: number;
  total: number;
  add: (item: CartItem) => void;
  setQty: (productId: string, size: string, qty: number) => void;
  remove: (productId: string, size: string) => void;
  clear: () => void;
  ready: boolean;
};
const CartCtx = createContext<Ctx | null>(null);
const KEY = "cart:v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(items)); }, [items, ready]);

  const add = useCallback((it: CartItem) => setItems((prev) => {
    const i = prev.findIndex((p) => p.productId === it.productId && p.size === it.size);
    if (i === -1) return [...prev, { ...it, quantity: Math.min(it.quantity, it.max) }];
    const next = [...prev];
    next[i] = { ...next[i], max: it.max, quantity: Math.min(next[i].quantity + it.quantity, it.max) };
    return next;
  }), []);
  const setQty = useCallback((id: string, size: string, qty: number) => setItems((prev) =>
    prev.map((p) => (p.productId === id && p.size === size ? { ...p, quantity: Math.max(1, Math.min(qty, p.max)) } : p))), []);
  const remove = useCallback((id: string, size: string) =>
    setItems((prev) => prev.filter((p) => !(p.productId === id && p.size === size))), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<Ctx>(() => ({
    items, ready, add, setQty, remove, clear,
    count: items.reduce((s, i) => s + i.quantity, 0),
    total: items.reduce((s, i) => s + i.quantity * i.price, 0),
  }), [items, ready, add, setQty, remove, clear]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
