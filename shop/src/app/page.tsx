import { ProductGrid } from "@/components/ProductGrid";
import { getFeaturedProducts } from "@/lib/supabase/public";

export const revalidate = 60;

export default async function Home() {
  const products = await getFeaturedProducts();
  if (!products.length) return <p className="p-4 text-body">Скоро.</p>;
  return (
    <>
      <p className="px-3 md:px-4 pb-1 text-micro text-black/60">Футболки и худи. Оверсайз, свободные и лёгкие.</p>
      <ProductGrid products={products} />
    </>
  );
}
