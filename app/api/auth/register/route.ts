import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import { corsOptions, withCors } from "@/lib/cors";

export async function OPTIONS(request: NextRequest) {
  return corsOptions(request);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, username, email, password } = body;

    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanUsername = typeof username === "string" ? username.trim() : "";
    const cleanEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";

    if (
      !cleanName ||
      !cleanUsername ||
      !cleanEmail ||
      typeof password !== "string" ||
      !password
    ) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Nama, username, email, dan password wajib diisi" },
          { status: 400 },
        ),
      );
    }

    if (cleanUsername.length < 3) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Username minimal 3 karakter" },
          { status: 400 },
        ),
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Format email tidak valid" },
          { status: 400 },
        ),
      );
    }

    if (password.length < 8) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Password minimal 8 karakter" },
          { status: 400 },
        ),
      );
    }

    // Cek duplikasi email atau username
    const [existingUser] = await db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
      })
      .from(users)
      .where(or(eq(users.email, cleanEmail), eq(users.username, cleanUsername)))
      .limit(1);

    if (existingUser) {
      const conflictField =
        existingUser.email === cleanEmail ? "Email" : "Username";
      return withCors(
        request,
        NextResponse.json(
          { message: `${conflictField} sudah terdaftar` },
          { status: 409 },
        ),
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [createdUser] = await db
      .insert(users)
      .values({
        name: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        password: hashedPassword,
        role: "user",
      })
      .returning({
        id: users.id,
        name: users.name,
        username: users.username,
        email: users.email,
        role: users.role,
        created_at: users.created_at,
      });

    return withCors(
      request,
      NextResponse.json(
        {
          message: "Registrasi berhasil. Silakan masuk.",
          user: createdUser,
        },
        { status: 201 },
      ),
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Format JSON pada body tidak valid" },
          { status: 400 },
        ),
      );
    }

    console.error("Register error:", error);
    return withCors(
      request,
      NextResponse.json(
        { message: "Terjadi kesalahan saat registrasi" },
        { status: 500 },
      ),
    );
  }
}
