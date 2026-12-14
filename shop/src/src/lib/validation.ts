import { SIZES, type Size } from "@/types";

export type ProductInput = {
  slug: string; name: string; description: string; composition: string; price: number;
  images: string[]; sizes: Record<Size, number>; is_active: boolean; is_featured: boolean; sort_order: number;
};

export function parseProduct(b: any): { ok: true; data: ProductInput } | { ok: false; error: string } {
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const name = str(b?.name), slug = str(b?.slug).toLowerCase();
  if (!name) return { ok: false, error: "Укажите название" };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { ok: false, error: "Slug: латиница, цифры и дефисы" };
  const price = Number(b?.price);
  if (!Number.isFinite(price) || price < 0) return { ok: false, error: "Некорректная цена" };
  const sizes = {} as Record<Size, number>;
  for (const s of SIZES) {
    const n = Number(b?.sizes?.[s] ?? 0);
    if (!Number.isInteger(n) || n < 0) return { ok: false, error: `Некорректный остаток для ${s}` };
    sizes[s] = n;
  }
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const images: string[] = Array.isArray(b?.images) ? b.images.filter((u: unknown) => typeof u === "string") : [];
  if (images.some((u) => !u.startsWith(base))) return { ok: false, error: "Недопустимый URL фото" };
  return {
    ok: true,
    data: {
      slug, name, price, images, sizes,
      description: str(b?.description), composition: str(b?.composition),
      is_active: !!b?.is_active, is_featured: !!b?.is_featured,
      sort_order: Number.isInteger(Number(b?.sort_order)) ? Number(b.sort_order) : 0,
    },
  };
}
