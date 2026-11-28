
"use client";

import { useCart } from "@/app/CartContext";
import type { CartItem } from "@/app/CartContext";

type AddToCartProps = {
  product: Omit<CartItem, "quantity">;
  available: boolean;
};

export default function AddToCart({
  product,
  available,
}: AddToCartProps) {
  const cart = useCart();
  const productQuantity = cart.getProductQuantity(product.id);

  if (!available) {
    return (
      <button
        type="button"
        disabled
        className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gray-100 dark:bg-zinc-800 text-gray-400 dark:text-gray-500 font-semibold cursor-not-allowed border border-gray-200 dark:border-zinc-700"
      >
        Slut i lager
      </button>
    );
  }

  return (
    <div className="flex flex-col w-full items-center gap-5">

      {productQuantity > 0 ? (
        <>
          {/* Quantity selector */}
          <div className="flex items-center justify-center gap-10 py-3">

            <button
              type="button"
              onClick={() =>
                cart.updateQuantity(product.id, productQuantity - 1)
              }
              className="text-2xl font-serif text-[#38291f] hover:opacity-50 transition-opacity"
              aria-label="Minska antal"
            >
              −
            </button>

            <span className="min-w-7.5 text-center text-2xl font-serif text-[#211912] dark:text-(--text-color) tabular-nums">
              {productQuantity}
            </span>

            <button
              type="button"
              onClick={() =>
                cart.updateQuantity(product.id, productQuantity + 1)
              }
              className="text-2xl font-serif text-[#38291f] hover:opacity-50 transition-opacity"
              aria-label="Öka antal"
            >
              +
            </button>

          </div>

          <p className="text-sm font-serif text-[#716153]">
            {productQuantity} st tillagda i varukorgen
          </p>

          <button
            type="button"
            onClick={() => cart.removeItem(product.id)}
            className="text-xs text-[#9b8876] underline underline-offset-4 hover:text-[#38291f] transition-colors"
          >
            Ta bort från varukorgen
          </button>
        </>
      ) : (
        /* Add to cart button */
        <button
          type="button"
          onClick={() => cart.addItem({ ...product, quantity: 1 })}
          className="
            w-full
            rounded-full
            bg-[#38291f]
            hover:bg-[#594333]
            text-[#f4e5d2]
            px-8
            py-5
            text-xl
            font-serif
            transition-all
            duration-300
          "
        >
          Lägg till i varukorgen
        </button>
      )}
    </div>
  );
}
