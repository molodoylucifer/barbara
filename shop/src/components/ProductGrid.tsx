import type { Product } from "@/types";
import { ProductCard } from "./ProductCard";

// Крупная сетка фото на белом фоне, без линий.
export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-2 gap-y-6 md:gap-x-4 md:gap-y-10 p-2 md:p-4">
      {products.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 4} />)}
    </div>
  );
}
