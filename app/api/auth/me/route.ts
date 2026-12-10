
import { NextRequest, NextResponse } from "next/server";
import { verifyToken, getBearerToken } from "@/lib/jwt";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { withCors, corsOptions } from "@/lib/cors";

// Handle preflight request
export async function OPTIONS(request: NextRequest) {
  return corsOptions(request);
}

// Get current authenticated user
export async function GET(request: NextRequest) {
  try {
    // Prioritaskan HttpOnly cookie
    // Fallback ke Bearer token jika tersedia
    const cookieToken = request.cookies.get("token")?.value;
    const token = cookieToken || getBearerToken(request);

    if (!token) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Tidak terautentikasi" },
          { status: 401 }
        )
      );
    }

    // Verifikasi JWT
    const payload = await verifyToken(token);

    if (!payload || typeof payload.id !== "number") {
      return withCors(
        request,
        NextResponse.json(
          { message: "Sesi tidak valid atau sudah kedaluwarsa" },
          { status: 401 }
        )
      );
    }

    // Ambil data user terbaru tanpa password
    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        username: users.username,
        role: users.role,
      })
      .from(users)
      .where(eq(users.id, payload.id))
      .limit(1);

    if (!user) {
      return withCors(
        request,
        NextResponse.json(
          { message: "User tidak ditemukan" },
          { status: 401 }
        )
      );
    }

    return withCors(
      request,
      NextResponse.json(
        { user },
        { status: 200 }
      )
    );

  } catch (error) {
    console.error("Auth me error:", error);

    return withCors(
      request,
      NextResponse.json(
        { message: "Terjadi kesalahan saat memverifikasi sesi" },
        { status: 500 }
      )
    );
  }
}
