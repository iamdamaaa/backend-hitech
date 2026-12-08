import { NextRequest, NextResponse } from "next/server";
import { getAllUsers, getUsersByRole } from "@/db/queries/user";

export async function GET(req: NextRequest) {
  const role = req.nextUrl.searchParams.get("role")?.trim();

  try {
    const data = role ? await getUsersByRole(role) : await getAllUsers();
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error("GET /api/users error:", error);
    return NextResponse.json(
      { message: "Gagal mengambil data user" },
      { status: 500 }
    );
  }
}