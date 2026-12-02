import { NextRequest, NextResponse, after } from "next/server";
import type Stripe from "stripe";
import { createPaidOrder, OrderCreationError } from "@/lib/order-service";
import { getStripeServer } from "@/lib/stripe-server";
import { calculateOrderPricing } from "@/lib/pricing";
import { getVariantPrices } from "@/lib/pricing-server";
import { sendOrderConfirmationOnce } from "@/lib/order-email";
import type { CreatePaidOrderInput } from "@/types/order";

const bad = (error: string, message: string, status = 400) =>
  NextResponse.json({ error, message }, { status });

export async function POST(request: NextRequest) {
  let transactionId: unknown;
  try {
    ({ transactionId } = await request.json());
  } catch {
    return bad("INVALID_JSON", "Request body måste vara giltig JSON.");
  }
  if (typeof transactionId !== "string" || !transactionId.startsWith("pi_")) {
    return bad("INVALID_TRANSACTION_ID", "Ett giltigt Stripe PaymentIntent-ID krävs.");
  }

  const stripe = getStripeServer();
  if (!stripe) {
    return bad("STRIPE_NOT_CONFIGURED", "Betalningar kan inte verifieras just nu.", 503);
  }

  let pi: Stripe.PaymentIntent;
  try {
    pi = await stripe.paymentIntents.retrieve(transactionId, { expand: ["latest_charge"] });
  } catch (stripeErr: unknown) {
    const errMessage = stripeErr instanceof Error ? stripeErr.message : "Okänt Stripe-fel";
    return bad("STRIPE_VERIFICATION_FAILED", `Transaktionen kunde inte verifieras mot Stripe: ${errMessage}`);
  }

  if (pi.status !== "succeeded") {
    return bad(
      "STRIPE_PAYMENT_NOT_SUCCEEDED",
      `Betalningen kunde inte verifieras hos Stripe (status hos Stripe: '${pi.status}'). Inga obetalda ordrar sparas.`
    );
  }

  // metadata.items sätts av create-payment-intent som [[variantId, quantity], ...]
  let lines: [number, number][];
  try {
    lines = JSON.parse(pi.metadata?.items ?? "");
    if (
      !Array.isArray(lines) ||
      lines.length === 0 ||
      !lines.every(
        (l) => Array.isArray(l) && Number.isInteger(l[0]) && l[0] > 0 && Number.isInteger(l[1]) && l[1] > 0
      )
    ) {
      throw new Error();
    }
  } catch {
    return bad("INVALID_PAYMENT_METADATA", "Betalningen saknar giltiga orderrader.");
  }

  try {
    const prices = await getVariantPrices(lines.map(([id]) => id));
    if (lines.some(([id]) => !prices.has(id))) {
      return bad("UNKNOWN_VARIANT", "Ordern innehåller en okänd artikel.");
    }

    const items = lines.map(([id, quantity]) => ({ variantId: id, quantity, unitPrice: prices.get(id)!.price }));
    const pricing = calculateOrderPricing(
      items.map((i) => ({ id: i.variantId, title: "", description: "", price: i.unitPrice, quantity: i.quantity })),
      pi.metadata.countryCode
    );

    if (Math.round(pricing.totalGross * 100) !== pi.amount) {
      return bad("AMOUNT_MISMATCH", "Betalt belopp stämmer inte med orderns pris.");
    }

    const charge = pi.latest_charge as Stripe.Charge | null;
    const addr = pi.shipping?.address;
    if (
      !charge?.payment_method_details ||
      !pi.receipt_email ||
      !pi.shipping?.name ||
      !addr?.line1 ||
      !addr.postal_code ||
      !addr.city ||
      !addr.country
    ) {
      return bad("MISSING_PAYMENT_DATA", "Betalningen saknar kund-, adress- eller betalmetodsuppgifter.");
    }

    const input: CreatePaidOrderInput = {
      transactionId: pi.id,
      paymentMethod: charge.payment_method_details.type === "klarna" ? "klarna" : "stripe",
      paymentStatus: pi.status,
      customer: {
        name: pi.shipping.name,
        email: pi.receipt_email,
        phone: pi.shipping.phone ?? undefined,
      },
      address: {
        street: [addr.line1, addr.line2].filter(Boolean).join(", "),
        postalCode: addr.postal_code,
        city: addr.city,
        country: addr.country,
      },
      items,
      totalCost: pricing.totalGross,
    };

    const orderResult = await createPaidOrder(input);
    after(() => sendOrderConfirmationOnce(orderResult.order_id));

    const status = orderResult.alreadyExists ? 200 : 201;
    return NextResponse.json(
      {
        success: true,
        message: orderResult.alreadyExists
          ? "Ordern var redan registrerad."
          : "Order och betalning har registrerats i databasen.",
        order: orderResult,
      },
      { status }
    );
  } catch (error: unknown) {
    if (error instanceof OrderCreationError) {
      return bad("ORDER_CREATION_FAILED", error.message, error.statusCode);
    }

    console.error("Serverfel vid skapande av order efter betalning:", error);
    const message = error instanceof Error ? error.message : "Internt databasfel.";
    return bad("INTERNAL_ERROR", message, 500);
  }
}
