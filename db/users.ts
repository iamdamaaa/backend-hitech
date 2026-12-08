import { pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 150 }).notNull().unique(),
  created_at: timestamp("created_at").defaultNow().notNull(),
  username: varchar("username", { length: 100 }).notNull().unique(),
  role: varchar("role", { length: 50 }).default("user").notNull(),
  password: text("password").notNull(),
});