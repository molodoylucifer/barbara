"use client";
import { useState } from "react";
import Link from "next/link";
import { SIZES, type Product, type Size } from "@/types";
import { useCart } from "./CartProvider";

export function AddToCart({ product }: { product: Product }) {
  const { add } = useCart();
  const [size, setSize] = useState<Size | null>(null);
  const [added, setAdded] = useState(false);

  const onAdd = () => {
    if (!size) return;
    add({
      productId: product.id, slug: product.slug, name: product.name, price: product.price,
      image: product.images[0] ?? null, size, quantity: 1, max: product.sizes[size],
    });
    setAdded(true);
  };

  return (
    <div className="space-y-3">
      <div className="label">Размер</div>
      <div className="grid grid-cols-4 gap-px bg-black border border-black">
        {SIZES.map((s) => {
          const stock = product.sizes[s] ?? 0;
          const active = size === s;
          return (
            <button key={s} type="button" disabled={stock <= 0}
              onClick={() => { setSize(s); setAdded(false); }}
              aria-pressed={active}
              className={`h-12 font-bold text-body ${active ? "bg-black text-white" : "bg-white"} ${stock <= 0 ? "text-black/30 line-through cursor-not-allowed" : ""}`}>
              {s}
            </button>
          );
        })}
      </div>
      <button type="button" className="btn" disabled={!size} onClick={onAdd}>
        {size ? "В корзину" : "Выберите размер"}
      </button>
      {added && <Link href="/cart" className="btn-outline">Перейти в корзину</Link>}
    </div>
  );
}
