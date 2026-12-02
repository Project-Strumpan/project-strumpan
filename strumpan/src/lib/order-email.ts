import { pool } from "@/lib/db";
import { isMailConfigured, sendMail } from "@/lib/mail";
import { formatSEK } from "@/lib/pricing";

export interface OrderEmailData {
  order_id: number;
  order_date: Date;
  total_cost: number;
  payment_method: string;
  customer: { name: string; email: string };
  address: { street: string; postal_code: string; city: string; country: string };
  items: { product_name: string; size: string; color: string | null; quantity: number; unit_price: number }[];
}

export async function loadOrderForEmail(orderId: number): Promise<OrderEmailData | null> {
  const [order] = await pool.query<
    {
      order_id: number; order_date: string; total_cost: string; name: string; email: string;
      street: string; postal_code: string; city: string; country: string; payment_method: string | null;
    }[]
  >(
    `
    SELECT o.order_id, o.order_date, o.total_cost,
           c.name, c.email,
           a.street, a.postal_code, a.city, a.country,
           (SELECT payment_method FROM Payments WHERE order_id = o.order_id LIMIT 1) AS payment_method
    FROM Orders o
    JOIN Customers c ON c.customer_id = o.customer_id
    JOIN Addresses a ON a.address_id = o.delivery_address_id
    WHERE o.order_id = ?
    `,
    [orderId]
  );
  if (!order) return null;

  const items = await pool.query<
    { product_name: string; size: string; color: string | null; quantity: number; unit_price: string }[]
  >(
    `
    SELECT p.product_name, pv.product_variant_size AS size, pv.color, oi.quantity, oi.unit_price
    FROM Order_items oi
    JOIN Product_variants pv ON pv.variant_id = oi.variant_id
    JOIN Products p ON p.product_id = pv.product_id
    WHERE oi.order_id = ?
    ORDER BY oi.order_item_id
    `,
    [orderId]
  );

  return {
    order_id: Number(order.order_id),
    order_date: new Date(order.order_date),
    total_cost: Number(order.total_cost),
    payment_method: order.payment_method ?? "stripe",
    customer: { name: order.name, email: order.email },
    address: { street: order.street, postal_code: order.postal_code, city: order.city, country: order.country },
    items: items.map((i) => ({
      product_name: i.product_name,
      size: i.size,
      color: i.color,
      quantity: Number(i.quantity),
      unit_price: Number(i.unit_price),
    })),
  };
}

// Names and addresses come from the customer, so everything is escaped before going into HTML.
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function buildOrderConfirmation(order: OrderEmailData): { subject: string; html: string; text: string } {
  const subject = `Order confirmation #${order.order_id} – Strumpan`;
  const variant = (i: OrderEmailData["items"][number]) => [i.size, i.color].filter(Boolean).join(", ");
  const method = order.payment_method === "klarna" ? "Klarna" : "Card";
  const date = order.order_date.toISOString().slice(0, 10);
  const addressLines = [
    order.customer.name,
    order.address.street,
    `${order.address.postal_code} ${order.address.city}`,
    order.address.country,
  ];

  const text = [
    `Hi ${order.customer.name},`,
    "",
    `Thank you for your order! We have received your payment and order #${order.order_id} is now being processed.`,
    "",
    `Order number: ${order.order_id}`,
    `Order date: ${date}`,
    `Payment method: ${method}`,
    "",
    ...order.items.map(
      (i) => `${i.quantity} × ${i.product_name} (${variant(i)}) – ${formatSEK(i.unit_price * i.quantity)}`
    ),
    "",
    `Total (incl. VAT and shipping): ${formatSEK(order.total_cost)}`,
    "",
    "Delivery address:",
    ...addressLines,
    "",
    "Best regards,",
    "Strumpan",
  ].join("\n");

  const rows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:6px 0">${i.quantity} × ${esc(i.product_name)}<br><span style="color:#6b7280;font-size:13px">${esc(variant(i))}</span></td>
        <td style="padding:6px 0;text-align:right;white-space:nowrap">${esc(formatSEK(i.unit_price * i.quantity))}</td>
      </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="en"><body style="margin:0;padding:24px;background:#f9fafb;font-family:Arial,sans-serif;color:#111827">
  <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:24px">
    <h1 style="font-size:20px;margin:0 0 12px">Thank you for your order!</h1>
    <p>Hi ${esc(order.customer.name)}, we have received your payment and order <strong>#${order.order_id}</strong> is now being processed.</p>
    <p style="color:#4b5563;font-size:14px">Order date: ${date}<br>Payment method: ${method}</p>
    <table style="width:100%;border-collapse:collapse;border-top:1px solid #e5e7eb;margin-top:16px">${rows}
      <tr><td style="padding:12px 0;border-top:1px solid #e5e7eb;font-weight:bold">Total (incl. VAT and shipping)</td>
      <td style="padding:12px 0;border-top:1px solid #e5e7eb;font-weight:bold;text-align:right;white-space:nowrap">${esc(formatSEK(order.total_cost))}</td></tr>
    </table>
    <h2 style="font-size:16px;margin:16px 0 4px">Delivery address</h2>
    <p style="margin:0">${addressLines.map(esc).join("<br>")}</p>
    <p style="margin-top:24px">Best regards,<br>Strumpan</p>
  </div>
</body></html>`;

  return { subject, html, text };
}

/**
 * Sends the order confirmation at most once per order. Marks confirmation_sent_at first, so parallel
 * calls (e.g. a page reload) cannot both send, and clears the mark if sending fails so it can be retried.
 * Never throws: it runs in after(), when the response has already been sent.
 */
export async function sendOrderConfirmationOnce(orderId: number): Promise<void> {
  if (!isMailConfigured()) {
    console.warn(`Order confirmation for order ${orderId} not sent: mail is not configured.`);
    return;
  }

  try {
    const claim = await pool.query<{ affectedRows: number }>(
      "UPDATE Orders SET confirmation_sent_at = CURRENT_TIMESTAMP WHERE order_id = ? AND confirmation_sent_at IS NULL",
      [orderId]
    );
    if (claim.affectedRows === 0) return; // already sent, or the order doesn't exist
  } catch (err) {
    console.error(`Could not mark order ${orderId} as confirmation sent:`, err);
    return;
  }

  try {
    const order = await loadOrderForEmail(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);
    await sendMail({ to: order.customer.email, ...buildOrderConfirmation(order) });
  } catch (err) {
    console.error(`Could not send order confirmation for order ${orderId}:`, err);
    try {
      await pool.query("UPDATE Orders SET confirmation_sent_at = NULL WHERE order_id = ?", [orderId]);
    } catch (resetErr) {
      console.error(`Could not clear confirmation_sent_at for order ${orderId}:`, resetErr);
    }
  }
}
