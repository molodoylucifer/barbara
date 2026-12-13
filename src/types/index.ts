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
  size: Size;
  quantity: number;
  max: number; // остаток на момент добавления
};
