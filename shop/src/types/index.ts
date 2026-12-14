export const SIZES = ["S", "M", "L", "XL"] as const;
export type Size = (typeof SIZES)[number];

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  composition: string;
  price: number;
  images: string[];
  sizes: Record<Size, number>;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
};

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string | null;
  quantity: number;
  max: number; // общий остаток на момент добавления
};

// Размеры в магазине не показываются. В базе остаются, поэтому остаток = сумма по всем размерам.
export const totalStock = (sizes: Partial<Record<Size, number>> | null | undefined) =>
  SIZES.reduce((sum, s) => sum + (Number(sizes?.[s]) || 0), 0);

// Размер с наибольшим остатком (для записи в заказ и списания остатка в базе).
export const pickSize = (sizes: Partial<Record<Size, number>> | null | undefined): Size =>
  SIZES.reduce((best, s) => ((Number(sizes?.[s]) || 0) > (Number(sizes?.[best]) || 0) ? s : best), SIZES[1]);
