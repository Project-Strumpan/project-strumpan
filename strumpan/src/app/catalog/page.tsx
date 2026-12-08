"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type {
  CatalogueProduct,
  ProductGender,
  ProductVariant,
  ProductWithVariants,
} from "@/types/product";

type CatalogProductItem = CatalogueProduct & {
  variants?: ProductVariant[];
};

const GENDER_LABELS: Record<ProductGender, string> = {
  man: "Men",
  woman: "Women",
  uni: "Unisex",
};

function  resolveImageSrc(imageUrl?: string | null): string | null {
  if (!imageUrl) return null;

  const trimmed = imageUrl.trim();
  if (!trimmed) return null;

  const fullPath =
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/")
      ? trimmed
      : `/media/images/socks/${trimmed}`;

  return encodeURI(fullPath);
}

export default function ProductCatalog() {
  const [products, setProducts] = useState<CatalogProductItem[]>([]);
  const [selectedGender, setSelectedGender] = useState<ProductGender | "">("");
  const [selectedSize, setSelectedSize] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});

  useEffect(() => {
    async function loadCatalogData() {
      try {
        const res = await fetch("/api/products");
        if (!res.ok) throw new Error("Could not fetch products");
        const baseProducts: CatalogueProduct[] = await res.json();

        const validProducts = baseProducts.filter(
          (e: CatalogueProduct) => e.price > 0
        );

        const productsWithVariants = await Promise.all(
          validProducts.map(async (product: CatalogueProduct) => {
            try {
              const detailRes = await fetch(`/api/products/${product.product_id}`);
              if (detailRes.ok) {
                const detail: ProductWithVariants = await detailRes.json();
                return {
                  ...product,
                  gender: product.gender ?? detail.gender ?? null,
                  variants: detail.variants,
                };
              }
            } catch {
              // Ignore if fetching product details fails
            }
            return { ...product, variants: [] };
          })
        );

        setProducts(productsWithVariants);
      } catch {
        setError("Something went wrong while fetching the products.");
      } finally {
        setLoading(false);
      }
    }

    loadCatalogData();
  }, []);

  const availableSizes = useMemo(() => {
    const sizes = new Set<string>();
    products.forEach((p) => {
      p.variants?.forEach((v) => {
        if (v.size) sizes.add(v.size);
      });
    });
    return Array.from(sizes).sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((product: CatalogProductItem) => {
      const matchesGender =
        selectedGender === "" || product.gender === selectedGender;

      const matchesSize =
        selectedSize === "" ||
        (product.variants &&
          product.variants.some((v: ProductVariant) => v.size === selectedSize));

      const matchesPrice =
        maxPrice === "" || product.price <= Number(maxPrice);

      return matchesGender && matchesSize && matchesPrice;
    });
  }, [products, selectedGender, selectedSize, maxPrice]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 text-gray-500">
        <p className="animate-pulse text-lg font-medium">Loading products...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg"
        role="alert"
      >
        {error}
      </div>
    );
  } 
  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-800 dark:text-(--text-color-headings)">
          Socks &amp; Assortment
        </h1>
        <p className="mt-2 text-sm text-gray-600 dark:text-(--text-color-subheadings)">
          Explore our range of comfortable socks for every occasion.
        </p>
      </div>

      {/* Filter section */}
      <div className="bg-foreground p-4 rounded-xl shadow-sm mb-6 flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1.5 flex-1 min-w-[140px]">
          <label
            htmlFor="gender-filter"
            className="text-xs font-semibold text-zinc-800 dark:text-mauve-500 uppercase tracking-wider"
          >
            Gender
          </label>
          <select
            id="gender-filter"
            value={selectedGender}
            onChange={(event) =>
              setSelectedGender(event.target.value as ProductGender | "")
            }
            className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value="">All genders</option>
            <option value="man">Men</option>
            <option value="woman">Women</option>
            <option value="uni">Unisex</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 flex-1 min-w-35">
          <label
            htmlFor="size-filter"
            className="text-xs font-semibold text-zinc-800 dark:text-mauve-500 uppercase tracking-wider"
          >
            Size
          </label>
          <select
            id="size-filter"
            value={selectedSize}
            onChange={(event) => setSelectedSize(event.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value="">All sizes</option>
            {availableSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 flex-1 min-w-35">
          <label
            htmlFor="price-filter"
            className="text-xs font-semibold text-zinc-800 dark:text-mauve-500 uppercase tracking-wider"
          >
            Max price (kr)
          </label>
          <input
            id="price-filter"
            type="number"
            min="0"
            placeholder="Example: 150"
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
            className="w-full rounded-lg border border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-black dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedGender("");
            setSelectedSize("");
            setMaxPrice("");
          }}
          className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-white hover:bg-foreground hover:text-zinc-800 transition-colors"
        >
          Clear filters
        </button>
      </div>

      <p className="text-sm text-zinc-800 dark:text-(--text-color) mb-6">
        Showing{" "}
        <span className="font-semibold text-white">
          {filteredProducts.length}
        </span>{" "}
        of {products.length} products
      </p>

      {filteredProducts.length === 0 ? (
        <div className="text-center py-16 bg-foreground rounded-2xl border border-dashed border-zinc-800">
          <p className="text-gray-500 dark:text-gray-400 font-medium">
            No products match your filters.
          </p>
        </div>
      ) : (
        <div className="grid bg-grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {filteredProducts.map((product: CatalogProductItem) => {
            const totalStock =
              product.variants?.reduce(
                (acc: number, v: ProductVariant) =>
                  acc + (v.available_quantity ?? 0),
                0
              ) ?? 0;

            const uniqueSizes = Array.from(
              new Set(product.variants?.map((v: ProductVariant) => v.size) || [])
            );

            const resolvedSrc = resolveImageSrc(product.image_url);
            const hasImageError = imageErrors[product.product_id];

            return (
              <Link
                key={product.product_id}
                href={`/products/${product.product_id}`}
                className="group flex flex-col justify-between rounded-xl bg-foreground p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md hover:border-indigo-500 dark:hover:border-indigo-500"
              >
                <div>
                  <div className="relative w-full h-80 mb-4 overflow-hidden rounded-lg bg-gray-100 dark:bg-zinc-800 flex items-center justify-center">
                    {resolvedSrc && !hasImageError ? (
                      <img
                        src={resolvedSrc}
                        alt={product.name}
                        onError={() => {
                          setImageErrors((prev) => ({
                            ...prev,
                            [product.product_id]: true,
                          }));
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      /* next.js image version
                      <Image
                        src={resolvedSrc}
                        alt={product.name}
                        onError={() => {
                          setImageErrors((prev) => ({
                            ...prev,
                            [product.product_id]: true,
                          }));
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                      /> */
                    ) : (
                      <span className="text-xs text-gray-400 dark:text-gray-500 font-medium">
                        No image
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold text-zinc-800 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {product.name}
                    </h2>
                    {product.gender && (
                      <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                        {GENDER_LABELS[product.gender] ?? product.gender}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                    {product.description || "No description available."}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-100 dark:border-zinc-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-gray-400 uppercase tracking-wider font-medium">
                      Sizes
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        totalStock > 0
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                          : "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400"
                      }`}
                    >
                      {totalStock > 0 ? "In stock" : "Out of stock"}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {uniqueSizes.length > 0
                        ? uniqueSizes.join(", ")
                        : "No sizes"}
                    </span>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-200 whitespace-nowrap">
                      {product.price} kr
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}