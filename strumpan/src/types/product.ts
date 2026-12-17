export type ProductGender = "man" | "woman" | "uni";
export type ProductVariant = {
  variant_id: number;
  size: string;
  color: string | null;
  sku: string;
  available_quantity: number;
};

export type ProductWithVariants = {
  product_id: number;
  category_id: number;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  gender: ProductGender | null;
  variants: ProductVariant[];
};

export type CatalogueProduct = {
  product_id: number;
  category_id: number;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  gender: ProductGender | null;
};