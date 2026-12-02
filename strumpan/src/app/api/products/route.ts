/*
 * GET endpoint for products
 * Author: Alan Tokarev
 * Date: 2026-10-04
 * Dependencies: next/server, @/lib/db -> mariadb, .env.local, @/types/product
 */

import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

import type { CatalogueProduct } from "@/types/product";

export async function GET(request: Request) {
    let connection;

    try {
        const { searchParams } = new URL(request.url);
        const genderParam = searchParams.get("gender")?.toUpperCase();
        const validGenders = ["MAN", "WOMEN", "UNI"];
        const hasValidGenderFilter = genderParam && validGenders.includes(genderParam);

        connection = await pool.getConnection();

        const query = hasValidGenderFilter
            ? `
            SELECT 
                product_id,
                category_id,
                product_name AS name,
                product_description AS description,
                price,
                picture_url AS image_url,
                gender
            FROM Products
            WHERE gender = ?
            ORDER BY product_id ASC
            `
            : `
            SELECT 
                product_id,
                category_id,
                product_name AS name,
                product_description AS description,
                price,
                picture_url AS image_url,
                gender
            FROM Products
            ORDER BY product_id ASC
            `;

        const products = await connection.query<CatalogueProduct[]>(
            query,
            hasValidGenderFilter ? [genderParam] : []
        );

        return NextResponse.json(products, { status: 200 });
    } catch (error) {
        console.error("Failed to fetch products", error);
        return NextResponse.json(
            { error: "Failed to fetch products" },
            { status: 500 }
        );
    } finally {
        connection?.release();
    }
}