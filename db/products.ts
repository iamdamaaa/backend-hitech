import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export interface ProductRating {
  rate: number;
  count: number;
}

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  product_name: varchar("product_name", { length: 100 }).notNull(),
  price: integer("price").notNull(),
  description: text("description"),
  category: varchar("category", { length: 100 }),
  image: text("image"),
  rating: jsonb("rating")
    .$type<ProductRating>()
    .notNull()
    .default({ rate: 0, count: 0 }),
  stok: integer("stok").notNull().default(0),
  dibuatPada: timestamp("dibuat_pada").defaultNow().notNull(),
});
