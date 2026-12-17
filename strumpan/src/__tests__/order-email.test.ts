import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { pool } from "../lib/db";
import { buildOrderConfirmation, sendOrderConfirmationOnce, type OrderEmailData } from "../lib/order-email";

const order: OrderEmailData = {
  order_id: 42,
  order_date: new Date("2026-12-02T10:00:00Z"),
  total_cost: 346,
  payment_method: "klarna",
  customer: { name: "<script>alert(1)</script>", email: "erik@example.se" },
  address: { street: "Drottninggatan 10", postal_code: "111 51", city: "Stockholm", country: "SE" },
  items: [
    { product_name: "Ullstrumpa", size: "39-42", color: "Grå", quantity: 2, unit_price: 89 },
    { product_name: "Bambustrumpa", size: "43-46", color: null, quantity: 1, unit_price: 129 },
  ],
};

describe("Order confirmation email", () => {
  let queries: { sql: string; params?: unknown[] }[];
  const mockPool = pool as unknown as { query: (sql: string, params?: unknown[]) => Promise<unknown> };
  const realQuery = mockPool.query;

  beforeEach(() => {
    queries = [];
    // Never reach the real SMTP server: point at a closed local port.
    process.env.SMTP_HOST = "127.0.0.1";
    process.env.SMTP_PORT = "1";
    process.env.SMTP_USER = "test";
    process.env.SMTP_PASSWORD = "test";
    process.env.MAIL_FROM = "Strumpan <order@example.se>";
  });

  after(async () => {
    mockPool.query = realQuery;
    try {
      await pool.end();
    } catch {}
  });

  it("builds subject, text and HTML with items and total, escaping customer input", () => {
    const mail = buildOrderConfirmation(order);
    assert.match(mail.subject, /#42/);
    assert.match(mail.text, /2 × Ullstrumpa \(39-42, Grå\)/);
    assert.match(mail.text, /346,00/);
    assert.match(mail.html, /Bambustrumpa/);
    assert.ok(!mail.html.includes("<script>"), "customer name must be HTML-escaped");
    assert.match(mail.html, /&lt;script&gt;/);
  });

  it("does nothing when the order is already marked as sent", async () => {
    mockPool.query = async (sql: string, params?: unknown[]) => {
      queries.push({ sql, params });
      return { affectedRows: 0 };
    };
    await sendOrderConfirmationOnce(42);
    assert.equal(queries.length, 1);
    assert.match(queries[0].sql, /confirmation_sent_at IS NULL/);
  });

  it("does nothing when mail is not configured", async () => {
    delete process.env.SMTP_HOST;
    mockPool.query = async (sql: string) => {
      queries.push({ sql });
      return { affectedRows: 1 };
    };
    await sendOrderConfirmationOnce(42);
    assert.equal(queries.length, 0);
  });

  it("clears the sent mark again when sending fails", async () => {
    mockPool.query = async (sql: string, params?: unknown[]) => {
      queries.push({ sql, params });
      if (sql.includes("IS NULL")) return { affectedRows: 1 };
      if (sql.includes("FROM Orders o")) {
        return [{
          order_id: 42, order_date: "2026-12-02", total_cost: "346.00", name: "Erik", email: "erik@example.se",
          street: "Drottninggatan 10", postal_code: "111 51", city: "Stockholm", country: "SE", payment_method: "klarna",
        }];
      }
      if (sql.includes("FROM Order_items")) return [];
      return { affectedRows: 1 };
    };
    await sendOrderConfirmationOnce(42); // must not throw: it runs in after()
    assert.match(queries.at(-1)!.sql, /SET confirmation_sent_at = NULL/);
    assert.deepEqual(queries.at(-1)!.params, [42]);
  });
});
