
"use client";

import Link from "next/link";
import { useEffect, useContext, useState, use } from "react";
import { getProduct } from "@/lib/api-client";
import type { ProductWithVariants } from "@/types/product";
import { CartContext } from "@/app/CartContext";
import AddToCart from "../AddToCart";

type ProductPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default function ProductPage({ params }: ProductPageProps) {
  const resolvedParams = use(params);
  const productId = Number(resolvedParams.id);

  const [product, setProduct] = useState<ProductWithVariants | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    getProduct(productId)
      .then((data) => {
        setProduct(data);
        setImageError(false);
        const firstInStock = data.variants?.find((v) => (v.available_quantity ?? 0) > 0);
        const initialVariant = firstInStock ?? data.variants?.[0];
        if (initialVariant) {
          setSelectedVariantId(initialVariant.variant_id);
        }
      })
      .catch(() => {
        setError(true);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [productId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#e9dfd2] flex items-center justify-center font-serif text-[#38291f]">
        Laddar produkt...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-[#e9dfd2] flex flex-col items-center justify-center px-6 text-center">
        <h1 className="text-3xl font-serif text-[#38291f] mb-3">
          Produkten kunde inte hittas
        </h1>
        <p className="text-[#74685d] mb-6">
          Produkten du söker existerar inte eller så uppstod ett fel.
        </p>
        <Link
          href="/catalog"
          className="underline text-[#38291f]"
        >
          ← Tillbaka till produktlistan
        </Link>
      </div>
    );
  }

  // Calculate total stock
  const totalStock =
    product.variants?.reduce(
      (acc, v) => acc + (v.available_quantity ?? 0),
      0
    ) ?? 0;

  const selectedVariant =
    product.variants?.find((v) => v.variant_id === selectedVariantId) ??
    product.variants?.[0] ??
    null;
  const selectedStock = selectedVariant ? (selectedVariant.available_quantity ?? 0) : totalStock;

  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-8 sm:py-12">
      <div className="max-w-337.5 mx-auto">
        <Link
          href="/catalog"
          className="inline-block mb-6 text-sm text-[#74685d] hover:text-[#38291f] transition-colors"
        >
          ← Tillbaka till produktlistan
        </Link>

        {/* Product container */}
        <div className="bg-foreground min-h-162.5 p-6 sm:p-10 lg:p-14">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">

            {/* Product images */}
            <div className="flex flex-col sm:flex-row gap-4">

              {/* Main product image */}
              <div className="w-full sm:flex-1 h-100 sm:h-137.5 lg:h-157.5 overflow-hidden">

                {product.image_url && !imageError ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#8b7968]">
                    <span className="text-5xl mb-3">◇</span>
                    <span className="text-sm font-serif">
                      Ingen produktbild tillgänglig
                    </span>
                  </div>
                )}

              </div>
            </div>

            <div className="flex flex-col py-2 lg:py-0">
              <div>
                <span className="text-xs tracking-[0.2em] uppercase text-[#8b7968]">
                  Produkt #{product.product_id}
                </span>

                <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-serif font-normal leading-tight text-[#211912] dark:text-(--text-color-headings)">
                  {product.name}
                </h1>

                <p className="mt-6 text-base sm:text-lg leading-relaxed font-serif text-[#716153] dark:text-(--text-color-subheadings)">
                  {product.description ||
                    "Ingen beskrivning tillgänglig."}
                </p>
              </div>

              {/* Price */}
              <div className="mt-12 text-center">
                <span className="text-2xl font-serif text-[#211912] dark:text-(--text-color-headings)">
                  {product.price} kr
                </span>
              </div>

              {/* Varianter och lagerstatus */}
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="block font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Tillgängliga varianter (Storlek / Färg):
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {product.variants?.length ? (
                      product.variants.map((variant) => {
                        const isSelected = selectedVariant?.variant_id === variant.variant_id;
                        return (
                          <button
                            type="button"
                            key={variant.variant_id}
                            onClick={() => setSelectedVariantId(variant.variant_id)}
                            className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                              isSelected
                                ? "bg-indigo-600 text-white border-indigo-600 font-semibold"
                                : "bg-gray-100 dark:bg-zinc-800 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-zinc-700 hover:border-indigo-400"
                            }`}
                          >
                            {variant.size} {variant.color ? `(${variant.color})` : ""} ({variant.available_quantity} st)
                          </button>
                        );
                      })
                    ) : (
                      <span className="text-gray-600 dark:text-gray-400">Inga storlekar tillgängliga</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="block font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Lagerstatus:
                  </span>
                  <span
                    className={`font-medium ${
                      totalStock > 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {totalStock > 0 ? `${totalStock} st i lager totalt` : "Slut i lager"}
                  </span>
                </div>
              </div>

              {/* Köpknapp */}
              <div className="mt-8">
                <AddToCart
                  product={{
                    id: String(selectedVariant?.variant_id ?? product.product_id),
                    variantId: selectedVariant?.variant_id,
                    title: product.name,
                    description: product.description ?? "",
                    price: product.price,
                    size: selectedVariant?.size,
                    color: selectedVariant?.color ?? undefined,
                    picture_url: product.image_url,
                    availableStock: selectedStock,
                  }}
                  available={selectedStock > 0}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
