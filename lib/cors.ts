// src/lib/cors.ts
import { NextRequest, NextResponse } from "next/server";

const DEFAULT_ORIGINS = ["http://localhost:5173"];

function getAllowedOrigins(): string[] {
  const envOrigins = process.env.CORS_ORIGIN;
  if (!envOrigins) return DEFAULT_ORIGINS;

  return envOrigins
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function withCors(
  request: NextRequest,
  response: NextResponse
): NextResponse {
  const allowedOrigins = getAllowedOrigins();
  const requestOrigin = request.headers.get("origin");

  // Jika memakai credentials ("include" / withCredentials: true), origin harus spesifik (bukan "*")
  const originToAllow =
    requestOrigin && allowedOrigins.includes(requestOrigin)
      ? requestOrigin
      : allowedOrigins[0];

  response.headers.set("Access-Control-Allow-Origin", originToAllow);
  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  response.headers.set("Vary", "Origin");

  return response;
}
 
export function corsOptions(request: NextRequest): NextResponse {
  return withCors(request, new NextResponse(null, { status: 204 }));
}