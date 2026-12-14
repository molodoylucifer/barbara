import Image from "next/image";
import Link from "next/link";
import { totalStock, type Product } from "@/types";
import { formatPrice } from "@/lib/format";

export function ProductCard({ p, priority = false }: { p: Product; priority?: boolean }) {
  const soldOut = totalStock(p.sizes) <= 0;
  return (
    <Link href={`/product/${p.slug}`} className="group block bg-white" aria-label={p.name}>
      <div className="relative aspect-[3/4] bg-grey">
        {p.images[0] && (
          <Image src={p.images[0]} alt={p.name} fill priority={priority}
            sizes="(min-width:1024px) 33vw, 50vw"
            className={`object-cover transition-opacity group-hover:opacity-90 ${soldOut ? "opacity-40" : ""}`} />
        )}
      </div>
      <div className="flex items-baseline justify-between gap-2 pt-2 text-micro">
        <span>{formatPrice(p.price)}</span>
        {soldOut && <span className="text-black/50">нет в наличии</span>}
      </div>
    </Link>
  );
}
