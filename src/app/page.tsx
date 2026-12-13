import { ProductGrid } from "@/components/ProductGrid";
import { getFeaturedProducts } from "@/lib/supabase/public";

export const revalidate = 60;

export default async function Home() {
  const products = await getFeaturedProducts();
  if (!products.length) return <p className="p-4 label">Скоро.</p>;
  return <ProductGrid products={products} />;
}
