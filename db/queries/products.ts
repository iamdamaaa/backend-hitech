import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";

export async function getAllProducts() {
  return await db.select().from(products);
}

export async function getProductById(id: number) {
  const rows = await db.select().from(products).where(eq(products.id, id));
  return rows[0] ?? null;
}

export async function createProduct(payload: {
  product_name: string;
  price: number;
  description?: string | null;
  category?: string | null;
  image?: string | null;
  rating?: { rate: number; count: number };
  stok?: number;
}) {
  const [inserted] = await db
    .insert(products)
    .values({
      product_name: payload.product_name,
      price: payload.price,
      description: payload.description ?? null,
      category: payload.category ?? null,
      image: payload.image ?? null,
      rating: payload.rating ?? { rate: 0, count: 0 },
      stok: payload.stok ?? 0,
    })
    .returning();

  return inserted;
}

export async function updateProduct(
  id: number,
  updates: {
    product_name?: string;
    price?: number;
    description?: string | null;
    category?: string | null;
    image?: string | null;
    rating?: { rate: number; count: number };
    stok?: number;
  },
) {
  const values: Record<string, unknown> = {};

  if (updates.product_name !== undefined) {
    values.product_name = updates.product_name;
  }
  if (updates.price !== undefined) {
    values.price = updates.price;
  }
  if (updates.description !== undefined) {
    values.description = updates.description;
  }
  if (updates.category !== undefined) {
    values.category = updates.category;
  }
  if (updates.image !== undefined) {
    values.image = updates.image;
  }
  if (updates.rating !== undefined) {
    values.rating = updates.rating;
  }
  if (updates.stok !== undefined) {
    values.stok = updates.stok;
  }

  const [updated] = await db
    .update(products)
    .set(values)
    .where(eq(products.id, id))
    .returning();

  return updated ?? null;
}

export async function replaceProduct(
  id: number,
  payload: {
    product_name: string;
    price: number;
    description: string | null;
    category: string | null;
    image: string | null;
    rating: { rate: number; count: number };
    stok: number;
  },
) {
  const [replaced] = await db
    .update(products)
    .set({
      product_name: payload.product_name,
      price: payload.price,
      description: payload.description,
      category: payload.category,
      image: payload.image,
      rating: payload.rating,
      stok: payload.stok,
    })
    .where(eq(products.id, id))
    .returning();

  return replaced ?? null;
}

export async function deleteProduct(id: number) {
  const [deleted] = await db
    .delete(products)
    .where(eq(products.id, id))
    .returning();

  return deleted ?? null;
}