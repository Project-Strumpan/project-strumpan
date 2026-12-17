import { pool } from "@/lib/db";

/** Auktoritativa priser från MariaDB per variant_id (så att klienten inte kan sätta sitt eget pris). */
export async function getVariantPrices(
  variantIds: number[]
): Promise<Map<number, { price: number; title: string }>> {
  const priceMap = new Map<number, { price: number; title: string }>();
  if (variantIds.length === 0) return priceMap;

  const conn = await pool.getConnection();
  try {
    const placeholders = variantIds.map(() => "?").join(", ");
    const rows = await conn.query<{ variant_id: number; price: string; product_name: string }[]>(
      `
      SELECT pv.variant_id, p.price, p.product_name
      FROM Product_variants pv
      JOIN Products p ON p.product_id = pv.product_id
      WHERE pv.variant_id IN (${placeholders})
      `,
      variantIds
    );
    for (const row of rows) {
      priceMap.set(Number(row.variant_id), { price: Number(row.price), title: row.product_name });
    }
  } finally {
    conn.release();
  }
  return priceMap;
}
