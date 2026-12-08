import { SignJWT, jwtVerify } from "jose";

const secret = process.env.JWT_SECRET;

if (!secret) {
  throw new Error("JWT_SECRET belum diatur di environment variable (.env / .env.local)");
}

const secretKey = new TextEncoder().encode(secret);

/**
 * Membuat token JWT dari data user (payload).
 * Jangan masukkan password ke dalam payload.
 */
export async function signToken(user) {
  return await new SignJWT({
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username,
    role: user.role, // contoh: 'admin' atau 'user'
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(secretKey);
}

/**
 * Memverifikasi token JWT dan mengembalikan payload jika valid.
 * Mengembalikan null jika token kosong, tidak valid, atau kedaluwarsa.
 */
export async function verifyToken(token) {
  if (!token || typeof token !== "string") {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, secretKey);
    return payload;
  } catch {
    return null;
  }
}

/**
 * Mengambil token Bearer dari header Authorization pada Request Next.js.
 * Mengembalikan string token atau null jika format tidak sesuai.
 */
export function getBearerToken(request) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  return token || null;
}
