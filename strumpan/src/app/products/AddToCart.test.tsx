import { describe, it, expect} from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import '@testing-library/jest-dom/vitest';
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

import AddToCart from "./AddToCart";
import { CartItem, CartProvider } from "@/app/CartContext";
import { ProductWithVariants } from "@/types/product";

const product: CartItem = {
    id: "1",
    title: "Test product",
    description: "Test description",
    price: 100,
    quantity: 0,
    availableStock: 10,
    picture_url:
      "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=300&q=80",
};

function renderComponent() {
    return render(
        <CartProvider>
            <AddToCart product={product} available={true} />
        </CartProvider>
    );
}

const addToCartText: string = "Add to cart";
const increaseQuantityLabel: string = "Increase quantity"
const decreaseQuantityLabel: string = "Decrease quantity"
const productQuantityLabel: string = "Product quantity"


afterEach(() => {
    cleanup();
    localStorage.clear();
});

describe("AddToCart", () => {

    it("should show Add to cart when opening the product page", () => {
        renderComponent();

        expect(
            screen.getByText(addToCartText)
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("button", { name: increaseQuantityLabel})
        ).not.toBeInTheDocument();

        expect(
            screen.queryByRole("button", { name: decreaseQuantityLabel })
        ).not.toBeInTheDocument();
    });

    it("Buttons to change the quantity of the product should show when add to cart is pressed once", async () => {
        const user = userEvent.setup();

        renderComponent();

        await user.click(
            screen.getByText(addToCartText)
        );

        expect(
            screen.getByRole("button", { name: increaseQuantityLabel })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", { name: decreaseQuantityLabel })
        ).toBeInTheDocument();
    });

    it("The customer should be able to add the quantity of a product that is available in the stock", async () => {
        const user = userEvent.setup();

        renderComponent();

        await user.click(
            screen.getByText(addToCartText)
        );

        await user.click(
            screen.getByRole("button", { name: increaseQuantityLabel })
        );

        expect(screen.getByLabelText(productQuantityLabel)).toHaveTextContent("2");
    });

    it("The customer should be able to decrease the quantity of product to be added to the cart", async () => {
        const user = userEvent.setup();

        renderComponent();
        await user.click(
            screen.getByText(addToCartText)
        );

        await user.click(
            screen.getByRole("button", { name: increaseQuantityLabel })
        );

        await user.click(
            screen.getByRole("button", { name: decreaseQuantityLabel })
        );

        expect(screen.getByLabelText(productQuantityLabel)).toHaveTextContent("1");
    });
 
    it("Buttons to change the quantity of the product shouldn’t be visible upon opening the page", async () => {
        const user = userEvent.setup();

        renderComponent();
        screen.debug()
        await user.click(
            screen.getByText(addToCartText)
        );

        await user.click(
            screen.getByRole("button", { name: decreaseQuantityLabel })
        );

        expect(
            screen.getByText(addToCartText)
        ).toBeInTheDocument();
    });
});