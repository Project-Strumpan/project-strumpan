// First import: sets up the Next.js request-scope storage before next/server loads.
import { withRequestScope } from "./helpers/request-scope";
import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { pool } from "../lib/db";
import { createPaidOrder, OrderCreationError } from "../lib/order-service";
import { setStripeServerInstance } from "../lib/stripe-server";
import { POST as handlePostPaymentOrder } from "../app/api/orders/from-payment/route";
import type { CreatePaidOrderInput } from "../types/order";
import { NextRequest } from "next/server";

const validKlarnaPaymentInput: CreatePaidOrderInput = {
  transactionId: "klarna_tx_test_12345",
  paymentMethod: "klarna",
  paymentStatus: "paid",
  customer: {
    name: "Erik Johansson",
    email: "erik.johansson@example.se",
    phone: "+46701234567",
  },
  address: {
    street: "Drottninggatan 10",
    postalCode: "111 51",
    city: "Stockholm",
    country: "Sverige",
  },
  items: [
    { variantId: 1, quantity: 2, unitPrice: 89.0 },
    { variantId: 2, quantity: 1, unitPrice: 129.0 },
  ],
  totalCost: 307.0,
};

describe("PRO-13: Order creation on payment success (MariaDB & Klarna)", () => {
  let mockConnection: any;
  let queryCalls: Array<{ sql: string; params?: any[] }>;

  beforeEach(() => {
    queryCalls = [];
    mockConnection = {
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release: async () => {},
      query: async (sql: string, params?: any[]) => {
        queryCalls.push({ sql, params });
        return [];
      },
    };

    // Ersätt pool.getConnection med vår mock
    (pool as any).getConnection = async () => mockConnection;
  });

  after(async () => {
    try {
      await pool.end();
    } catch {}
  });

  describe("createPaidOrder - Kärnlogik för MariaDB", () => {
    it("ska skapa order, artiklar, kunddata och tidsstämplar i MariaDB vid godkänd Klarna-betalning", async () => {
      let queryCount = 0;
      mockConnection.query = async (sql: string, params?: any[]) => {
        queryCalls.push({ sql, params });
        queryCount++;

        // 1. Idempotenskontroll
        if (queryCount === 1) return [];
        // 2. Sök befintlig kund
        if (queryCount === 2) return [];
        // 3. Insert kund
        if (queryCount === 3) return { insert_id: 42, affected_rows: 1 };
        // 4. Insert adress
        if (queryCount === 4) return { insert_id: 101, affected_rows: 1 };
        // 5. Insert order
        if (queryCount === 5) return { insert_id: 555, affected_rows: 1 };
        // 6. Insert item 1
        if (queryCount === 6) return { insert_id: 1001, affected_rows: 1 };
        // 7. Update inventory 1
        if (queryCount === 7) return { affected_rows: 1 };
        // 8. Insert item 2
        if (queryCount === 8) return { insert_id: 1002, affected_rows: 1 };
        // 9. Update inventory 2
        if (queryCount === 9) return { affected_rows: 1 };
        // 10. Insert payment
        if (queryCount === 10) return { insert_id: 999, affected_rows: 1 };

        return [];
      };

      let committed = false;
      mockConnection.commit = async () => {
        committed = true;
      };

      const result = await createPaidOrder(validKlarnaPaymentInput);

      assert.equal(committed, true);
      assert.equal(result.order_id, 555);
      assert.equal(result.customer_id, 42);
      assert.equal(result.order_status, "paid");
      assert.equal(result.total_cost, 307.0);
      assert.equal(result.items.length, 2);

      // Verifiera betalningsposten
      assert.equal(result.payment.payment_method, "klarna");
      assert.equal(result.payment.payment_status, "paid");
      assert.equal(result.payment.transaction_id, "klarna_tx_test_12345");
      assert.equal(result.payment.total_amount, 307.0);

      // Verifiera att ordern sparades som 'paid' med CURRENT_TIMESTAMP
      const orderInsert = queryCalls.find((c) => c.sql.includes("INSERT INTO Orders"));
      assert.ok(orderInsert, "INSERT INTO Orders måste anropas");
      assert.ok(orderInsert.sql.includes("'paid'"), "Order status måste vara 'paid'");
      assert.ok(orderInsert.sql.includes("CURRENT_TIMESTAMP"), "Tidsstämpel måste registreras");

      // Verifiera att betalningen registrerades med metod 'klarna' och status 'paid'
      const paymentInsert = queryCalls.find((c) => c.sql.includes("INSERT INTO Payments"));
      assert.ok(paymentInsert, "INSERT INTO Payments måste anropas");
      assert.ok(paymentInsert.params?.includes("klarna"), "Betalningsmetod måste vara 'klarna'");
    });

    it("ska avvisa och INTE skapa någon order om betalningen misslyckats eller avbrutits (inga obetalda ordrar)", async () => {
      let connectionRequested = false;
      (pool as any).getConnection = async () => {
        connectionRequested = true;
        return mockConnection;
      };

      const failedPaymentInput: CreatePaidOrderInput = {
        ...validKlarnaPaymentInput,
        paymentStatus: "failed",
      };

      await assert.rejects(
        async () => {
          await createPaidOrder(failedPaymentInput);
        },
        (err: any) => {
          assert.ok(err instanceof OrderCreationError);
          assert.match(err.message, /Order kan inte sparas eftersom betalningen inte är godkänd/);
          return true;
        }
      );

      // Säkerställ att vi inte ens kontaktade databasen för att spara en preliminär obetald order
      assert.equal(connectionRequested, false);
    });

    it("ska avvisa och INTE skapa order om betalningsstatus är pending", async () => {
      let connectionRequested = false;
      (pool as any).getConnection = async () => {
        connectionRequested = true;
        return mockConnection;
      };

      const pendingPaymentInput: CreatePaidOrderInput = {
        ...validKlarnaPaymentInput,
        paymentStatus: "pending",
      };

      await assert.rejects(
        async () => {
          await createPaidOrder(pendingPaymentInput);
        },
        /Order kan inte sparas eftersom betalningen inte är godkänd/
      );

      assert.equal(connectionRequested, false);
    });

    it("ska vara idempotent och returnera befintlig order om samma transaktion anropas igen", async () => {
      let queryCount = 0;
      mockConnection.query = async (sql: string, params?: any[]) => {
        queryCalls.push({ sql, params });
        queryCount++;

        // 1. Idempotenskontroll: Hittar befintlig betalning och order
        if (queryCount === 1) {
          return [
            {
              payment_id: 999,
              order_id: 555,
              payment_method: "klarna",
              payment_status: "paid",
              total_amount: 307.0,
              transaction_id: "klarna_tx_test_12345",
              payment_date: new Date("2026-11-17T12:00:00Z"),
              customer_id: 42,
              order_status: "paid",
              total_cost: 307.0,
              order_date: new Date("2026-11-17T12:00:00Z"),
            },
          ];
        }

        // 2. Hämtar befintliga items
        if (queryCount === 2) {
          return [
            { order_item_id: 1001, variant_id: 1, quantity: 2, unit_price: 89.0 },
            { order_item_id: 1002, variant_id: 2, quantity: 1, unit_price: 129.0 },
          ];
        }

        return [];
      };

      const result = await createPaidOrder(validKlarnaPaymentInput);

      assert.equal(result.order_id, 555);
      assert.equal(result.alreadyExists, true);

      // Verifiera att inga nya INSERTs kördes
      const insertCalls = queryCalls.filter((c) => c.sql.includes("INSERT INTO"));
      assert.equal(insertCalls.length, 0);
    });

    it("ska göra rollback om ett fel uppstår under transaktionen", async () => {
      mockConnection.query = async (sql: string) => {
        if (sql.includes("SELECT") && sql.includes("Payments")) return [];
        throw new Error("Databasfel vid anslutning");
      };

      let rolledBack = false;
      mockConnection.rollback = async () => {
        rolledBack = true;
      };

      await assert.rejects(
        async () => {
          await createPaidOrder(validKlarnaPaymentInput);
        },
        /Databasfel vid anslutning/
      );

      assert.equal(rolledBack, true);
    });
  });

  describe("API Endpoint POST /api/orders/from-payment", () => {
    // 2 x variant 1 (89 kr) + 1 x variant 2 (129 kr) = 307 kr + 39 kr frakt
    const succeededIntent = {
      id: "pi_verified_klarna_succeeded_999",
      status: "succeeded",
      amount: 34600,
      currency: "sek",
      receipt_email: "erik.johansson@example.se",
      metadata: { countryCode: "SE", items: JSON.stringify([[1, 2], [2, 1]]) },
      shipping: {
        name: "Erik Johansson",
        phone: "+46701234567",
        address: { line1: "Drottninggatan 10", line2: null, postal_code: "111 51", city: "Stockholm", country: "SE" },
      },
      latest_charge: { payment_method_details: { type: "klarna" } },
    };

    const mockStripe = (intent: object) =>
      setStripeServerInstance({
        paymentIntents: { retrieve: async (id: string) => ({ ...intent, id }) },
      } as any);

    let afterTasks: unknown[] = [];
    const post = async (body: string) => {
      const scoped = await withRequestScope(() =>
        handlePostPaymentOrder(
          new NextRequest("http://localhost:3000/api/orders/from-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
          })
        )
      );
      afterTasks = scoped.afterTasks;
      return scoped.result;
    };

    beforeEach(() => {
      let insertId = 10;
      mockConnection.query = async (sql: string, params?: any[]) => {
        queryCalls.push({ sql, params });
        if (sql.includes("FROM Product_variants")) {
          return [
            { variant_id: 1, price: "89.00", product_name: "Strumpa A" },
            { variant_id: 2, price: "129.00", product_name: "Strumpa B" },
          ];
        }
        if (sql.includes("INSERT")) return { insert_id: insertId++ };
        return [];
      };
    });

    after(() => setStripeServerInstance(null));

    it("ska returnera HTTP 400 vid ogiltig JSON", async () => {
      const response = await post("ogiltig-json-string");
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error, "INVALID_JSON");
    });

    it("ska returnera HTTP 503 när Stripe inte är konfigurerat", async () => {
      const key = process.env.STRIPE_SECRET_KEY;
      delete process.env.STRIPE_SECRET_KEY;
      setStripeServerInstance(null);
      try {
        const response = await post(JSON.stringify({ transactionId: "pi_x" }));
        assert.equal(response.status, 503);
      } finally {
        if (key !== undefined) process.env.STRIPE_SECRET_KEY = key;
      }
    });

    it("ska neka order om Stripe rapporterar att betalningen inte är godkänd", async () => {
      mockStripe({ ...succeededIntent, status: "requires_payment_method" });
      const response = await post(JSON.stringify({ transactionId: "pi_x", paymentStatus: "paid" }));
      assert.equal(response.status, 400);
      const json = await response.json();
      assert.equal(json.error, "STRIPE_PAYMENT_NOT_SUCCEEDED");
      assert.match(json.message, /requires_payment_method/);
    });

    it("ska ignorera klientens priser och spara order med Stripes kund- och Klarna-data", async () => {
      mockStripe(succeededIntent);
      const response = await post(
        JSON.stringify({ ...validKlarnaPaymentInput, transactionId: "pi_verified_klarna_succeeded_999", totalCost: 1 })
      );
      assert.equal(response.status, 201);

      const json = await response.json();
      assert.equal(json.order.order_status, "paid");
      assert.equal(json.order.payment.payment_method, "klarna");
      assert.equal(json.order.payment.transaction_id, "pi_verified_klarna_succeeded_999");
      assert.equal(json.order.total_cost, 346);
      assert.deepEqual(
        json.order.items.map((i: any) => [i.variant_id, i.quantity, i.unit_price]),
        [[1, 2, 89], [2, 1, 129]]
      );
      assert.equal(afterTasks.length, 1, "order confirmation email should be scheduled");
      const customerInsert = queryCalls.find((c) => c.sql.includes("INSERT INTO Customers"));
      assert.equal(customerInsert?.params?.[1], "erik.johansson@example.se");
    });

    it("ska sätta betalmetod 'stripe' för kortbetalning", async () => {
      mockStripe({ ...succeededIntent, latest_charge: { payment_method_details: { type: "card" } } });
      const response = await post(JSON.stringify({ transactionId: "pi_card" }));
      assert.equal(response.status, 201);
      assert.equal((await response.json()).order.payment.payment_method, "stripe");
    });

    it("ska returnera HTTP 400 om betalt belopp inte matchar databaspriserna", async () => {
      mockStripe({ ...succeededIntent, amount: 100 });
      const response = await post(JSON.stringify({ transactionId: "pi_x" }));
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error, "AMOUNT_MISMATCH");
      assert.equal(afterTasks.length, 0, "no email without an order");
    });

    it("ska returnera HTTP 400 om leveransadress saknas på PaymentIntent", async () => {
      mockStripe({ ...succeededIntent, shipping: null });
      const response = await post(JSON.stringify({ transactionId: "pi_x" }));
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error, "MISSING_PAYMENT_DATA");
    });

    it("ska returnera HTTP 400 om metadata.items saknas", async () => {
      mockStripe({ ...succeededIntent, metadata: {} });
      const response = await post(JSON.stringify({ transactionId: "pi_x" }));
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error, "INVALID_PAYMENT_METADATA");
    });
  });
});
