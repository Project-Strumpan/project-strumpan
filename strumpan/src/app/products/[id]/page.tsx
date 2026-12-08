
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, use } from "react";
import { getProduct } from "@/lib/api-client";
import type { ProductVariant, ProductWithVariants } from "@/types/product";
import type { ProductMediaItem } from "@/types/product-media";
import AddToCart from "../AddToCart";

type ProductPageProps = {
  params: Promise<{
    id: string;
  }>;
};

type VariantWithOptionalImage = ProductVariant & {
  image_url?: string | null;
  picture_url?: string | null;
};

interface GalleryItem {
  id: string;
  media_type: "image" | "video";
  src: string;
  variant_id: number | null;
  sort_order: number;
}

function resolveMediaSrc(rawPath?: string | null): string | null {
  if (!rawPath) return null;

  const trimmed = rawPath.trim();
  if (!trimmed) return null;

  const fullPath =
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/")
      ? trimmed
      : `/media/images/socks/${trimmed}`;

  return encodeURI(fullPath);
}

function getVariantRawImage(variant?: ProductVariant | null): string | null {
  if (!variant) return null;
  const v = variant as VariantWithOptionalImage;
  return v.image_url || v.picture_url || null;
}

export default function ProductPage({ params }: ProductPageProps) {
  const resolvedParams = use(params);
  const productId = Number(resolvedParams.id);

  const [product, setProduct] = useState<ProductWithVariants | null>(null);
  const [productMedia, setProductMedia] = useState<ProductMediaItem[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [activeMediaIndex, setActiveMediaIndex] = useState<number>(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [brokenMediaIds, setBrokenMediaIds] = useState<Record<string, boolean>>({});

  // Håll koll på bildfel för huvudbild och enskilda varianter
  //const [mainImageError, setMainImageError] = useState(false);
  //const [variantImageErrors, setVariantImageErrors] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setLoading(true);
    setError(false);
    setSelectedVariantId(null);
    setActiveMediaIndex(0);
    setBrokenMediaIds({});

    Promise.all([
      getProduct(productId),
      fetch(`/api/products/${productId}/media`)
        .then((res) => (res.ok ? res.json() : []))
        .catch(() => []),
    ])
      .then(([productData, mediaData]) => {
        setProduct(productData);
        setProductMedia(Array.isArray(mediaData) ? mediaData : []);
      })
      .catch(() => {
        setError(true);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [productId]);

  const galleryItems = useMemo<GalleryItem[]>(() => {
    if (!product) return [];

    const items: GalleryItem[] = [];
    const seenSrcs = new Set<string>();

    const sortedMedia = [...productMedia].sort((a, b) => {
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return a.media_id - b.media_id;
    });

    for (const media of sortedMedia) {
      const resolved = resolveMediaSrc(media.media_url);
      if (!resolved || seenSrcs.has(resolved)) continue;
      seenSrcs.add(resolved);

      items.push({
        id: `media-${media.media_id}`,
        media_type: media.media_type,
        src: resolved,
        variant_id: media.variant_id,
        sort_order: media.sort_order,
      });
    }

    const fallbackMainSrc = resolveMediaSrc(product.image_url);
    if (fallbackMainSrc && !seenSrcs.has(fallbackMainSrc)) {
      seenSrcs.add(fallbackMainSrc);
      items.unshift({
        id: "product-main",
        media_type: "image",
        src: fallbackMainSrc,
        variant_id: null,
        sort_order: -1,
      });
    }

    for (const variant of product.variants ?? []) {
      const variantSrc = resolveMediaSrc(getVariantRawImage(variant));
      if (variantSrc && !seenSrcs.has(variantSrc)) {
        seenSrcs.add(variantSrc);
        items.push({
          id: `variant-${variant.variant_id}`,
          media_type: "image",
          src: variantSrc,
          variant_id: variant.variant_id,
          sort_order: 9999,
        });
      }
    }

    return items;
  }, [product, productMedia]);

  function handleSelectVariant(variantId: number) {
    const isAlreadySelected = selectedVariantId === variantId;
    const nextVariantId = isAlreadySelected ? null : variantId;
    setSelectedVariantId(nextVariantId);

    // Jump to the first media item linked to this variant if one exists
    if (nextVariantId !== null) {
      const matchingIndex = galleryItems.findIndex(
        (item) => item.variant_id === nextVariantId
      );
      if (matchingIndex !== -1) {
        setActiveMediaIndex(matchingIndex);
      }
    }
  }

  function handlePrevMedia() {
    if (galleryItems.length <= 1) return;
    setActiveMediaIndex((prev) =>
      prev === 0 ? galleryItems.length - 1 : prev - 1
    );
  }

  function handleNextMedia() {
    if (galleryItems.length <= 1) return;
    setActiveMediaIndex((prev) =>
      prev === galleryItems.length - 1 ? 0 : prev + 1
    );
  }

  if (loading) {
    return (
      <div className="bg-[#e9dfd2] dark:bg-background flex items-center justify-center font-serif text-[#38291f] dark:text-(--text-color)">
        Loading product...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="w-full max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Product not found
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          The product you are looking for does not exist or an error occurred.
        </p>
        <Link
          href="/catalog"
          className="underline text-[#38291f]"
        >
          ← Back to products
        </Link>
      </div>
    );
  }

  const totalStock =
    product.variants?.reduce(
      (acc, v) => acc + (v.available_quantity ?? 0),
      0
    ) ?? 0;

  const selectedVariant =
    product.variants?.find((v) => v.variant_id === selectedVariantId) ?? null;

  const isSelectionValid =
    selectedVariant !== null && (selectedVariant.available_quantity ?? 0) > 0;

  const safeIndex =
    galleryItems.length > 0
      ? Math.min(activeMediaIndex, galleryItems.length - 1)
      : 0;
  const activeMedia = galleryItems[safeIndex] ?? null;
  const isActiveMediaBroken = activeMedia
    ? Boolean(brokenMediaIds[activeMedia.id])
    : false;

  const variantLinkedCount =
    selectedVariantId !== null
      ? galleryItems.filter((item) => item.variant_id === selectedVariantId).length
      : 0;

  const cartPictureUrl =
    (activeMedia?.media_type === "image" ? activeMedia.src : null) ??
    galleryItems.find((item) => item.media_type === "image")?.src ??
    product.image_url;

    
return (
  <main className="min-h-screen bg-background px-4 py-8 sm:px-8 sm:py-12">
    <div className="max-w-337.5 mx-auto">
      <Link
        href="/catalog"
        className="inline-block mb-6 text-sm text-[#74685d] hover:text-[#38291f] transition-colors"
      >
        ← Back to products
      </Link>

      {/* Product container */}
      <div className="bg-foreground min-h-162.5 p-6 sm:p-10 lg:p-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">

          {/* Product media gallery */}
          <div className="flex flex-col gap-4">

            {/* Main media viewer */}
            <div className="relative w-full h-100 sm:h-137.5 lg:h-157.5 overflow-hidden bg-[#f5f0ea]">

              {activeMedia && !isActiveMediaBroken ? (
                activeMedia.media_type === "image" ? (
                  <img
                    src={activeMedia.src}
                    alt={
                      selectedVariant
                        ? `${product.name} - ${selectedVariant.size}${
                            selectedVariant.color
                              ? ` (${selectedVariant.color})`
                              : ""
                          }`
                        : product.name
                    }
                    onError={() =>
                      setBrokenMediaIds((prev) => ({
                        ...prev,
                        [activeMedia.id]: true,
                      }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <video
                    key={activeMedia.src}
                    src={activeMedia.src}
                    controls
                    playsInline
                    className="w-full h-full object-cover"
                  />
                )
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-[#8b7968]">
                  <span className="text-sm font-serif">
                    No media available
                  </span>
                </div>
              )}

              {/* Previous / Next navigation */}
              {galleryItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevMedia}
                    aria-label="Previous media"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 text-[#38291f] flex items-center justify-center shadow hover:bg-white transition"
                  >
                    ‹
                  </button>

                  <button
                    type="button"
                    onClick={handleNextMedia}
                    aria-label="Next media"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 text-[#38291f] flex items-center justify-center shadow hover:bg-white transition"
                  >
                    ›
                  </button>

                  <span className="absolute bottom-3 right-3 px-3 py-1 text-xs bg-black/65 text-white">
                    {safeIndex + 1} / {galleryItems.length}
                  </span>
                </>
              )}
            </div>

            {/* Thumbnail gallery */}
            {galleryItems.length > 1 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs tracking-[0.2em] uppercase text-[#8b7968]">
                    Media ({galleryItems.length})
                  </span>

                  {selectedVariant && variantLinkedCount > 0 && (
                    <span className="text-xs text-[#8b7968]">
                      {variantLinkedCount} linked to selected variant
                    </span>
                  )}
                </div>

                <div className="flex gap-3 overflow-x-auto p-1">
                  {galleryItems.map((item, index) => {
                    const isCurrent = index === safeIndex;
                    const isBroken = Boolean(brokenMediaIds[item.id]);

                    const isVariantMatch =
                      selectedVariantId !== null &&
                      item.variant_id === selectedVariantId;

                    let borderClasses =
                      "border-[#d7c4ae] hover:border-[#8b7968]";

                    if (isCurrent && isVariantMatch) {
                      borderClasses =
                        "border-[#8b7968] ring-2 ring-[#b9a58f] shadow-sm";
                    } else if (isCurrent) {
                      borderClasses =
                        "border-[#38291f] ring-2 ring-[#b9a58f]";
                    } else if (isVariantMatch) {
                      borderClasses =
                        "border-[#b9a58f] ring-2 ring-[#d7c4ae]";
                    } else if (
                      selectedVariantId !== null &&
                      variantLinkedCount > 0
                    ) {
                      borderClasses =
                        "border-[#d7c4ae] opacity-55 hover:opacity-100";
                    }

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveMediaIndex(index)}
                        title={
                          isVariantMatch
                            ? "Kopplad till vald variant"
                            : `Media ${index + 1}`
                        }
                        className={`relative w-16 h-16 shrink-0 overflow-hidden border-2 flex items-center justify-center bg-[#f5f0ea] transition ${borderClasses}`}
                      >
                        {isBroken ? (
                          <span className="text-[10px] text-[#8b7968] text-center px-1">
                            Couldn&apos;t be shown
                          </span>
                        ) : item.media_type === "image" ? (
                          <img
                            src={item.src}
                            alt={`${product.name} miniatyrbild ${index + 1}`}
                            onError={() =>
                              setBrokenMediaIds((prev) => ({
                                ...prev,
                                [item.id]: true,
                              }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="relative w-full h-full flex items-center justify-center bg-[#38291f] text-white">
                            <video
                              src={item.src}
                              muted
                              preload="metadata"
                              className="w-full h-full object-cover opacity-75"
                            />
                            <span className="absolute text-xs font-bold bg-black/70 px-2 py-1">
                              ▶
                            </span>
                          </div>
                        )}

                        {isVariantMatch && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#b9a58f] ring-1 ring-black/40"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Product information */}
          <div className="flex flex-col py-2 lg:py-0">

            {/* Product title and description */}
            <div>

              <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-serif font-normal leading-tight text-[#211912] dark:text-(--text-color-headings)">
                {product.name}
              </h1>

              <p className="mt-6 text-base sm:text-lg leading-relaxed font-serif text-[#716153] dark:text-(--text-color-subheadings)">
                {product.description ||
                  "No description available."}
              </p>
            </div>

            {/* Price */}
            <div className="mt-12 text-center">
              <span className="text-2xl font-serif text-[#211912] dark:text-(--text-color-headings)">
                {product.price} kr
              </span>
            </div>

            {/* Spacer */}
            <div className="flex-1 min-h-12" />

            {/* Variants and stock */}
            <div className="border-t border-[#d7c4ae] pt-6 mt-8">

              <div className="flex flex-row justify-between items-center gap-4">
                <h2 className="font-serif text-xl text-[#38291f] dark:text-(--text-color-headings) pb-4">
                  Select size / variant:
                </h2>
              </div>

              {product.variants?.length ? (
                <div className="flex flex-wrap gap-3">
                  {product.variants.map((variant) => {
                      const isOutOfStock = (variant.available_quantity ?? 0) <= 0;
                      const isSelected = selectedVariantId === variant.variant_id;


                    return (
                      <button
                        key={variant.variant_id}
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => handleSelectVariant(variant.variant_id)}
                        className={`border px-4 py-2 text-sm transition
                          ${
                            isSelected
                              ? "border-[#38291f] bg-[#38291f] text-white"
                              : "border-[#b9a58f] text-[#38291f] dark:text-(--text-color-subheadings) hover:border-[#38291f]"
                          }
                          ${
                            isOutOfStock
                              ? "opacity-40 cursor-not-allowed line-through"
                              : "cursor-pointer"
                          }
                        `}
                      >
                        {variant.size}
                        {variant.color
                          ? ` / ${variant.color}`
                          : ""}
                        {" "}({variant.available_quantity} st)
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[#74685d]">
                  No sizes available
                </p>
              )}

              {/* Selected variant information */}
              {selectedVariant && (
                <p className="mt-4 text-sm text-[#716153] font-serif">
                  Chosen variant: {selectedVariant.size}
                  {selectedVariant.color
                    ? ` / ${selectedVariant.color}`
                    : ""}
                </p>
              )}
            </div>

            {/* Add to cart */}
            <div className="mt-8">
              {!selectedVariant && totalStock > 0 && (
                <p className="text-xs text-[#8b7968] mb-3 text-center font-serif">
                  Please select a size above before adding the product to your cart.
                </p>
              )}

              <div
                className={
                  !isSelectionValid
                    ? "pointer-events-none opacity-50"
                    : ""
                }
              >
                <AddToCart
                  product={{
                    id: String(
                      selectedVariant?.variant_id ??
                      product.product_id
                    ),
                    title: selectedVariant
                      ? `${product.name} (${selectedVariant.size}${
                          selectedVariant.color
                            ? ` - ${selectedVariant.color}`
                            : ""
                        })`
                      : product.name,
                    description: product.description ?? "",
                    price: product.price,
                    picture_url: cartPictureUrl,
                    availableStock:
                      selectedVariant?.available_quantity ?? 0,
                  }}
                  available={true}
                />
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  </main>
);

}
