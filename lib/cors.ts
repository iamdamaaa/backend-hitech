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

function isOriginAllowed(origin: string, allowedOrigins: string[]): boolean {
  if (allowedOrigins.includes(origin)) return true;

  // Izinkan semua URL preview deployment Vercel milik frontend-hitech
  if (/^https:\/\/frontend-hitech-[a-z0-9-]+\.vercel\.app$/.test(origin)) {
    return true;
  }

  return false;
}

export function withCors(
  request: NextRequest,
  response: NextResponse
): NextResponse {
  const allowedOrigins = getAllowedOrigins();
  const requestOrigin = request.headers.get("origin");

  if (requestOrigin && isOriginAllowed(requestOrigin, allowedOrigins)) {
    response.headers.set("Access-Control-Allow-Origin", requestOrigin);
    response.headers.set("Access-Control-Allow-Credentials", "true");
  }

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