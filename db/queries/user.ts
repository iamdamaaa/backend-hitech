import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

const safeUserColumns = {
  id: users.id,
  username: users.username,
  name: users.name,
  email: users.email,
  role: users.role,
  createdAt: users.created_at,
};

export async function getAllUsers() {
  return await db
    .select(safeUserColumns)
    .from(users)
    .orderBy(asc(users.id));
}

export async function getUserById(id: number) {
  const rows = await db
    .select(safeUserColumns)
    .from(users)
    .where(eq(users.id, id));

  return rows[0] ?? null;
}

export async function getUsersByRole(role: string) {
  return await db
    .select(safeUserColumns)
    .from(users)
    .where(eq(users.role, role))
    .orderBy(desc(users.created_at));
}