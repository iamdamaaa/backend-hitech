import { NextResponse, NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { signToken } from "@/lib/jwt";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import { withCors, corsOptions } from "@/lib/cors";

export async function OPTIONS(request: NextRequest) {
  return corsOptions(request);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { identifier, email, username, password } = body;

    const loginKey = (identifier ?? email ?? username ?? "").trim();

    if (!loginKey || typeof password !== "string" || !password) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Email/username dan password wajib diisi" },
          { status: 400 },
        ),
      );
    }

    const [user] = await db
      .select()
      .from(users)
      .where(or(eq(users.email, loginKey), eq(users.username, loginKey)))
      .limit(1);

    if (!user || !user.password) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Kredensial tidak valid" },
          { status: 401 },
        ),
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Kredensial tidak valid" },
          { status: 401 },
        ),
      );
    }

    const token = await signToken({
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
    });

    const isProd = process.env.NODE_ENV === "production";

    const response = withCors(
      request,
      NextResponse.json(
        {
          message: "Login berhasil",
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            username: user.username,
            role: user.role,
          },
        },
        { status: 200 },
      ),
    );

    response.cookies.set("token", token, {
      httpOnly: true,
      sameSite: isProd ? "none" : "lax",
      secure: isProd,
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return response;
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

    console.error("Login error:", error);
    return withCors(
      request,
      NextResponse.json(
        { message: "Terjadi kesalahan saat login" },
        { status: 500 },
      ),
    );
  }
}