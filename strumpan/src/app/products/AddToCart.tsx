
"use client";

import { useCart } from "@/app/CartContext";
import type { CartItem } from "@/app/CartContext";

type AddToCartProps = {
  product: Omit<CartItem, "quantity">;
  available: boolean;
};

export default function AddToCart({
  product
}: AddToCartProps) {
  const cart = useCart();
  const productQuantity = cart.getProductQuantity(product.id);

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
              className="text-2xl font-serif text-[#38291f] dark:text-[#6c6866] hover:opacity-50 transition-opacity"
              aria-label="Decrease quantity"
            >
              −
            </button>

            <span className="min-w-7.5 text-center text-2xl font-serif text-[#211912] dark:text-(--text-color) tabular-nums" 
              aria-label="Product quantity"
            >
              {productQuantity}
            </span>

            <button
              type="button"
              onClick={() =>
                cart.updateQuantity(product.id, productQuantity + 1)
              }
              className="text-2xl font-serif text-[#38291f] dark:text-[#6c6866] hover:opacity-50 transition-opacity"
              aria-label="Increase quantity"
            >
              +
            </button>

          </div>


          <button
            type="button"
            onClick={() => cart.removeItem(product.id)}
            className="text-xs text-[#9b8876] underline underline-offset-4 hover:text-[#38291f] transition-colors"
            aria-label="Remove product from cart"
          >
            Remove from cart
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
          Add to cart
        </button>
      )}
    </div>
  );
}

