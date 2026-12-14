import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/Gallery";
import { AddToCart } from "@/components/AddToCart";
import { getProductBySlug } from "@/lib/supabase/public";
import { formatPrice } from "@/lib/format";

export const revalidate = 60;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  return p ? { title: p.name, description: "Оверсайз, свободный крой" } : {};
}

export default async function ProductPage({ params }: Props) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  return (
    <div className="lg:grid lg:grid-cols-[2fr_1fr] gap-4 px-2 md:px-4 pb-8">
      <Gallery images={p.images} name={p.name} />
      <aside className="lg:sticky lg:top-16 lg:self-start py-4 lg:py-0 space-y-5">
        <div>
          <h1 className="text-body font-bold">{p.name}</h1>
          <div className="mt-1 text-[20px]">{formatPrice(p.price)}</div>
          <p className="mt-1 text-body text-black/60">Оверсайз, свободный крой</p>
        </div>
        <AddToCart product={p} />
      </aside>
    </div>
  );
}
