import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types";
import { formatPrice } from "@/lib/format";

export function ProductCard({ p, priority = false }: { p: Product; priority?: boolean }) {
  const soldOut = Object.values(p.sizes).every((n) => n <= 0);
  return (
    <Link href={`/product/${p.slug}`} className="group block bg-white">
      <div className="relative aspect-[3/4] bg-grey">
        {p.images[0] && (
          <Image src={p.images[0]} alt={p.name} fill priority={priority}
            sizes="(min-width:1024px) 25vw, 50vw" className="object-cover" />
        )}
        {soldOut && <span className="absolute left-2 top-2 bg-black text-white label px-1.5 py-1">Нет в наличии</span>}
      </div>
      <div className="flex items-start justify-between gap-2 p-2 md:p-3">
        <span className="label group-hover:underline">{p.name}</span>
        <span className="label whitespace-nowrap">{formatPrice(p.price)}</span>
      </div>
    </Link>
  );
}
