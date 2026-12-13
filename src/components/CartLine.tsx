"use client";
import Image from "next/image";
import Link from "next/link";
import type { CartItem } from "@/types";
import { formatPrice } from "@/lib/format";
import { useCart } from "./CartProvider";

export function CartLine({ item }: { item: CartItem }) {
  const { setQty, remove } = useCart();
  return (
    <div className="flex gap-3 p-3 bg-white">
      <Link href={`/product/${item.slug}`} className="relative w-20 aspect-[3/4] bg-grey shrink-0">
        {item.image && <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />}
      </Link>
      <div className="flex-1 flex flex-col justify-between">
        <div className="flex justify-between gap-2">
          <div>
            <div className="label">{item.name}</div>
            <div className="label text-black/60">Размер {item.size}</div>
          </div>
          <div className="label whitespace-nowrap">{formatPrice(item.price * item.quantity)}</div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex border border-black">
            <button type="button" aria-label="Меньше" className="w-9 h-9 font-bold"
              onClick={() => setQty(item.productId, item.size, item.quantity - 1)}>−</button>
            <span className="w-9 h-9 flex items-center justify-center border-x border-black">{item.quantity}</span>
            <button type="button" aria-label="Больше" className="w-9 h-9 font-bold disabled:text-black/30"
              disabled={item.quantity >= item.max}
              onClick={() => setQty(item.productId, item.size, item.quantity + 1)}>+</button>
          </div>
          <button type="button" className="label underline" onClick={() => remove(item.productId, item.size)}>Удалить</button>
        </div>
      </div>
    </div>
  );
}
