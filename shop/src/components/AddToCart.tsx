"use client";
import { useRouter } from "next/navigation";
import { totalStock, type Product } from "@/types";
import { useCart } from "./CartProvider";

export function AddToCart({ product }: { product: Product }) {
  const { add } = useCart();
  const router = useRouter();
  const stock = totalStock(product.sizes);

  const onBuy = () => {
    add({
      productId: product.id, slug: product.slug, name: product.name, price: product.price,
      image: product.images[0] ?? null, quantity: 1, max: stock,
    });
    router.push("/cart");
  };

  return (
    <button type="button" aria-label="Купить" className="btn text-[20px]" disabled={stock <= 0} onClick={onBuy}>
      {stock <= 0 ? "×" : "→"}
    </button>
  );
}
