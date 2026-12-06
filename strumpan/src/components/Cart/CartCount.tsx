"use client";

import { useContext, useState } from "react";
import { CartContext } from "@/app/CartContext";
import CartButton from "./CartButton";
import Cartitems from "./CartItems";
import Link from "next/link";

export default function CartCount() {
    const cart = useContext(CartContext);
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
        <div
            className="relative"
            onMouseEnter={() => setIsOpen(true)}
            onMouseLeave={() => setIsOpen(false)}
        >
            <CartButton
                onClick={() => setIsOpen(false)}
                count={cart?.items.length ?? 0}
                fill="var(--blackOrWhite)"
            />

            {/* hover bridge */}
            {isOpen && (
                <div
                    className="absolute bg-white z-59 w-full max-w-md top-5 h-lvh"
                    onMouseEnter={() => setIsOpen(true)}

                />
            )}

            {/* Sidebar */}
            <aside
                className={`
                    absolute right-0 top-full mt-2 z-60
                    h-[90vh] w-screen max-w-md
                    flex flex-col
                    bg-white shadow-2xl rounded-lg
                    dark:bg-neutral-900
                    transition-all duration-300 ease-in-out
                    ${isOpen
                        ? "translate-y-0 opacity-100 visible"
                        : "-translate-y-4 opacity-0 invisible pointer-events-none"
                    }
                `}
                onMouseEnter={() => setIsOpen(true)}
                onMouseLeave={() => setIsOpen(false)}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b p-6 dark:border-neutral-700">
                    <h2 className="text-xl font-semibold dark:text-white">
                        Shopping Cart ({cart?.items.length ?? 0})
                    </h2>

                    <button
                        onClick={() => setIsOpen(false)}
                        className="text-2xl dark:text-white"
                    >
                        &times;
                    </button>
                </div>

                {/* Cart items */}
                <div className="flex-1 overflow-y-auto p-6">
                    {cart?.items.map((item) => (
                        <Cartitems key={item.id} product={item} />
                    ))}
                </div>

                {/* Checkout */}
                <div className="border-t p-6 dark:border-neutral-700">
                    <Link
                        href="/checkout" onClick={() => setIsOpen(false)}
                        className="flex w-full items-center justify-center rounded-xl bg-gray-900 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2"
                    >
                        Go to checkout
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
                </div>
            </aside>
        </div>
        </>
    );
}