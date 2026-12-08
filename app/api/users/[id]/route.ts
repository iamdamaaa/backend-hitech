import { NextRequest, NextResponse } from "next/server";
import { getUserById } from "@/db/queries/user";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const numericId = Number(id);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json(
      { message: "ID user tidak valid" },
      { status: 400 },
    );
  }

  try {
    const user = await getUserById(numericId);

    if (!user) {
      return NextResponse.json(
        { message: "User tidak ditemukan" },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: user }, { status: 200 });
  } catch (error) {
    console.error("GET /api/users/[id] error:", error);
    return NextResponse.json(
      { message: "Gagal mengambil detail user" },
      { status: 500 },
    );
  }
}
