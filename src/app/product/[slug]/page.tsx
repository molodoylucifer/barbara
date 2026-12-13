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
  return p ? { title: p.name, description: p.description.slice(0, 160) } : {};
}

export default async function ProductPage({ params }: Props) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  return (
    <div className="lg:grid lg:grid-cols-[2fr_1fr] border-b border-black">
      <Gallery images={p.images} name={p.name} />
      <aside className="lg:sticky lg:top-12 lg:self-start p-3 md:p-4 space-y-6 lg:border-l border-black">
        <div>
          <h1 className="text-title uppercase font-bold">{p.name}</h1>
          <div className="mt-3 text-[20px] font-bold">{formatPrice(p.price)}</div>
        </div>
        <AddToCart product={p} />
        {p.description && <p className="text-body whitespace-pre-line">{p.description}</p>}
        {p.composition && (
          <div><div className="label mb-1">Состав</div><p className="text-body">{p.composition}</p></div>
        )}
      </aside>
    </div>
  );
}
