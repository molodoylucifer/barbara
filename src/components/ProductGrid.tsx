import type { Product } from "@/types";
import { ProductCard } from "./ProductCard";

// Жёсткая модульная сетка: чёрные линии 1px между ячейками.
export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-black border-b border-black">
      {products.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 4} />)}
    </div>
  );
}
