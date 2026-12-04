"use client";

import { useContext, useState } from "react";
import { CartContext } from "@/app/CartContext";
import CartButton from "./CartButton";
import { Modal } from "react-bootstrap"
import Cartitems from "./CartItems";

export default function CartCount() {
    const cart = useContext(CartContext);

    const [isModalOpen, setIsModalOpen] = useState(false);
    
    return (
        <div className="relative" onMouseEnter={() => setIsModalOpen(true)} onMouseLeave={() => setIsModalOpen(false)}>
            <CartButton 
                count={cart?.items.length ?? 0}
                fill="var(--blackOrWhite)"
            />
            {isModalOpen && (
                <div className="absolute right-0 top-full z-50 pt-2">
                    <div className="w-80 rounded-lg bg-white p-4 shadow-xl dark:bg-neutral-800">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold">
                                Shopping Cart
                            </h2>

                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="text-xl"
                            >
                                x
                            </button>
                        </div>

                        {cart?.items.length ? (
                            <div>
                                {cart.items.map((item) => (
                                    <Cartitems key={item.id} product={item}/>
                                ))}
                            </div>
                        ) : (
                            <p>Your cart is empty.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}