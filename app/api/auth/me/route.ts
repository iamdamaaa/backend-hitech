import { NextRequest, NextResponse } from "next/server";
import { verifyToken, getBearerToken } from "@/lib/jwt";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

function applyCors(response: NextResponse) {
  response.headers.set("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  return response;
}

export async function OPTIONS() {
  return applyCors(new NextResponse(null, { status: 204 }));
}

export async function GET(request: NextRequest) {
  try {
    // Prioritaskan HttpOnly cookie, fallback ke Bearer header jika ada
    const cookieToken = request.cookies.get("token")?.value;
    const token = cookieToken || getBearerToken(request);

    if (!token) {
      return applyCors(
        NextResponse.json(
          { message: "Tidak terautentikasi" },
          { status: 401 },
        ),
      );
    }

    const payload = await verifyToken(token);
    if (!payload || typeof payload.id !== "number") {
      return applyCors(
        NextResponse.json(
          { message: "Sesi tidak valid atau sudah kedaluwarsa" },
          { status: 401 },
        ),
      );
    }

    // Ambil data user terbaru dari database (tanpa kolom password)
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
      return applyCors(
        NextResponse.json(
          { message: "User tidak ditemukan" },
          { status: 401 },
        ),
      );
    }

    return applyCors(
      NextResponse.json(
        {
          user,
        },
        { status: 200 },
      ),
    );
  } catch (error) {
    console.error("Auth me error:", error);
    return applyCors(
      NextResponse.json(
        { message: "Terjadi kesalahan saat memverifikasi sesi" },
        { status: 500 },
      ),
    );
  }
}