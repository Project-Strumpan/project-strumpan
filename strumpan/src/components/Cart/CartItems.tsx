import { CartContext, CartItem } from "@/context/CartContext"
import { useContext } from "react"
import Image from "next/image";

export default function Cartitems ({ product }: { product: CartItem }) {
    const cart = useContext(CartContext)
    return (
    <div
        key={product.id}
        className="flex gap-4 py-6 first:pt-0 last:pb-0"
    >
        {/* Image */}
        <Image
            src={product.picture_url || ""}
            alt=""
            aria-hidden="true"
            width={112}
            height={112}
            className="h-24 w-24 rounded-xl object-cover sm:h-28 sm:w-28"
        />

        {/* Details */}
        <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div className="flex justify-between gap-4">
            <div>
            <h3 className="font-medium text-gray-900 dark:text-gray-200">
                {product.title}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
                {product.description}
            </p>
            </div>

            <p className="font-medium text-gray-900 dark:text-gray-200" aria-label={"price of " + product.title} > 
            {(product.price * product.quantity).toFixed(2)} kr
            </p>
        </div>

        <div className="mt-4 flex items-center justify-between">
            {/* Quantity */}
            <div className="flex items-center rounded-lg border border-gray-200 dark:border-gray-400">
            <button
                className="flex h-8 w-8 items-center justify-center text-gray-500 transition hover:bg-gray-50 hover:text-gray-900"
                aria-label="Decrease quantity" onClick={() => cart!.removeOneFromCart(product.id)}
            >
                −
            </button>

            <span className="w-8 text-center text-sm dark:text-gray-200 font-medium">
                {product.quantity}
            </span>

            <button
                className="flex h-8 w-8 items-center justify-center text-gray-500 transition hover:bg-gray-50 hover:text-gray-900"
                aria-label="Increase quantity" onClick={() => cart!.addOneToCart(product.id)}
            >
                +
            </button>
            </div>

            <button className="text-sm font-medium text-gray-500 transition hover:text-red-600" onClick={() => cart!.deleteFromCart(product.id)}>
            Remove
            </button>
        </div>
        </div>
    </div>
    )
}