"use client"
import React from "react";
import { useContext } from "react"
import { CartContext } from "@/app/CartContext";
import Link from "next/link";

export default function CartPage() {
  const cart = useContext(CartContext);
  let cartItems = cart!.items;
  const subtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const shipping = subtotal >= 300 || subtotal == 0 ? 0 : 15;
  const total = subtotal + shipping;

  return (
    <main className="min-h-screen bg-background px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-10">
          <p className="text-sm font-medium text-gray-500">Shopping cart</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-gray-900 dark:text-(--text-color-headings) sm:text-4xl">
            Your cart
          </h1>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
          {/* Cart items */}
          <section className="rounded-2xl border border-gray-200 dark:border-(--border-color) bg-foreground dark:bg-(--foreground2) p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-5">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-(--text-color-headings)">
                Cart items
              </h2>

              <span className="text-sm text-gray-500">
                {cartItems.length} items
              </span>
            </div>

            <div className="divide-y divide-gray-100">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-4 py-6 first:pt-0 last:pb-0"
                >
                  {/* Image */}
                  <img
                    src={item.picture_url || ""}
                    aria-hidden="true"
                    className="h-24 w-24 rounded-xl object-cover sm:h-28 sm:w-28"
                  />

                  {/* Details */}
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex justify-between gap-4">
                      <div>
                        <h3 className="font-medium text-gray-900 dark:text-gray-200">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                          {item.description}
                        </p>
                      </div>

                      <p className="font-medium text-gray-900 dark:text-gray-200" aria-label={"price of " + item.title} > 
                        {(item.price * item.quantity).toFixed(2)} kr
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      {/* Quantity */}
                      <div className="flex items-center rounded-lg border border-gray-200 dark:border-gray-400">
                        <button
                          className="flex h-8 w-8 items-center justify-center text-gray-500 transition hover:bg-gray-50 hover:text-gray-900"
                          aria-label="Decrease quantity" onClick={() => cart!.removeOneFromCart(item.id)}
                        >
                          −
                        </button>

                        <span className="w-8 text-center text-sm dark:text-gray-200 font-medium">
                          {item.quantity}
                        </span>

                        <button
                          className="flex h-8 w-8 items-center justify-center text-gray-500 transition hover:bg-gray-50 hover:text-gray-900"
                          aria-label="Increase quantity" onClick={() => cart!.addOneToCart(item.id)}
                        >
                          +
                        </button>
                      </div>

                      <button className="text-sm font-medium text-gray-500 transition hover:text-red-600" onClick={() => cart!.deleteFromCart(item.id)}>
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Order summary */}
          <aside className="h-fit rounded-2xl border border-gray-200 dark:border-(--border-color) bg-foreground dark:bg-(--foreground2) p-6 shadow-sm lg:sticky lg:top-8">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-(--text-color-headings)">
              Order summary
            </h2>

            <div className="mt-6 space-y-4 text-sm">
              <div className="flex justify-between text-gray-600 dark:text-gray-300">
                <span>Subtotal</span>
                <span>{subtotal.toFixed(2)} kr</span>
              </div>

              <div className="flex justify-between text-gray-600 dark:text-gray-300">
                <span>Shipping</span>
                <span>
                  {shipping === 0 ? "Free" : `${shipping.toFixed(2)} kr`}
                </span>
              </div>

              <div className="border-t-2 border-gray-100 dark:border-gray-400 pt-4">
                <div className="flex justify-between text-base font-semibold text-gray-900 dark:text-white">
                  <span>Total</span>
                  <span>{total.toFixed(2)} kr</span>
                </div>
              </div>
            </div>

            <Link
              href="/checkout"
              className="mt-6 flex w-full items-center justify-center rounded-xl bg-gray-900 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2"
            >
              Go to checkout
              {/* Arrow right */}
              <svg
                className="ml-2 h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M3 10a1 1 0 011-1h9.586l-3.293-3.293a1 1 0 111.414-1.414l5 5a1 1 0 010 1.414l-5 5a1 1 0 01-1.414-1.414L13.586 11H4a1 1 0 01-1-1z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>

            <p className="mt-4 text-center text-xs text-gray-500">
              Taxes and shipping are calculated at checkout.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}