import { NextRequest, NextResponse } from "next/server";
import { getAllProducts, createProduct } from "@/db/queries/products";
import { verifyToken, getBearerToken } from "@/lib/jwt";
import { corsOptions, withCors } from "@/lib/cors";

export async function OPTIONS(request: NextRequest) {
  return corsOptions(request);
}

export async function GET(request: NextRequest) {
  try {
    const data = await getAllProducts();
    return withCors(request, NextResponse.json({ data }, { status: 200 }));
  } catch (error) {
    console.error("Error fetching products:", error);
    return withCors(
      request,
      NextResponse.json(
        { message: "Gagal mengambil data produk" },
        { status: 500 }
      )
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // 1. Ambil token JWT dari Bearer header atau HTTP-Only cookie `token`
    const token =
      getBearerToken(request) || request.cookies.get("token")?.value || null;

    console.log("PRODUCT POST AUTH DEBUG:", {
      hasBearer: Boolean(getBearerToken(request)),
      hasCookie: Boolean(request.cookies.get("token")?.value),
      tokenLength: token?.length ?? 0,
    });

    if (!token) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Unauthorized: token tidak ditemukan" },
          { status: 401 }
        )
      );
    }

    // 2. Verifikasi token JWT
    const decodedUser = await verifyToken(token);
    console.log("PRODUCT POST DECODED:", decodedUser);
    if (!decodedUser) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Unauthorized: token tidak valid atau kedaluwarsa" },
          { status: 401 }
        )
      );
    }

    // 3. Batasi hanya role 'admin'
    if (decodedUser.role !== "admin") {
      return withCors(
        request,
        NextResponse.json(
          { message: "Forbidden: hanya admin yang boleh menambahkan produk" },
          { status: 403 }
        )
      );
    }

    // 4. Parse & validasi body sesuai kolom tabel products
    const body = await request.json();
    const { product_name, price, description, category, image, rating, stok } =
      body;

    if (
      !product_name ||
      typeof product_name !== "string" ||
      !product_name.trim()
    ) {
      return withCors(
        request,
        NextResponse.json(
          { message: "product_name wajib diisi" },
          { status: 400 }
        )
      );
    }

    if (product_name.trim().length > 100) {
      return withCors(
        request,
        NextResponse.json(
          { message: "product_name maksimal 100 karakter" },
          { status: 400 }
        )
      );
    }

    const numericPrice = Number(price);
    if (
      price === undefined ||
      price === null ||
      price === "" ||
      !Number.isInteger(numericPrice) ||
      numericPrice <= 0
    ) {
      return withCors(
        request,
        NextResponse.json(
          { message: "price harus berupa bilangan bulat lebih dari 0" },
          { status: 400 }
        )
      );
    }

    const numericStok =
      stok !== undefined && stok !== null && stok !== "" ? Number(stok) : 0;
    if (!Number.isInteger(numericStok) || numericStok < 0) {
      return withCors(
        request,
        NextResponse.json(
          {
            message:
              "stok harus berupa bilangan bulat lebih dari atau sama dengan 0",
          },
          { status: 400 }
        )
      );
    }

    if (
      category !== undefined &&
      category !== null &&
      String(category).trim().length > 100
    ) {
      return withCors(
        request,
        NextResponse.json(
          { message: "category maksimal 100 karakter" },
          { status: 400 }
        )
      );
    }

    // Validasi kolom jsonb `rating` (mendukung objek { rate, count } maupun angka rate langsung)
    let ratingPayload = { rate: 0, count: 0 };
    if (rating !== undefined && rating !== null) {
      if (typeof rating === "number") {
        if (Number.isNaN(rating) || rating < 0 || rating > 5) {
          return withCors(
            request,
            NextResponse.json(
              { message: "rating harus berada di rentang 0 sampai 5" },
              { status: 400 }
            )
          );
        }
        ratingPayload = { rate: rating, count: 0 };
      } else if (typeof rating === "object" && !Array.isArray(rating)) {
        const rateVal = rating.rate !== undefined ? Number(rating.rate) : 0;
        const countVal = rating.count !== undefined ? Number(rating.count) : 0;

        if (Number.isNaN(rateVal) || rateVal < 0 || rateVal > 5) {
          return withCors(
            request,
            NextResponse.json(
              { message: "rating.rate harus berada di rentang 0 sampai 5" },
              { status: 400 }
            )
          );
        }
        if (!Number.isInteger(countVal) || countVal < 0) {
          return withCors(
            request,
            NextResponse.json(
              {
                message:
                  "rating.count harus berupa bilangan bulat lebih dari atau sama dengan 0",
              },
              { status: 400 }
            )
          );
        }

        ratingPayload = { rate: rateVal, count: countVal };
      } else {
        return withCors(
          request,
          NextResponse.json(
            {
              message:
                "rating harus berupa angka atau objek JSON { rate, count }",
            },
            { status: 400 }
          )
        );
      }
    }

    // 5. Simpan produk ke database
    const createdProduct = await createProduct({
      product_name: product_name.trim(),
      price: numericPrice,
      description:
        typeof description === "string" ? description.trim() || null : null,
      category: typeof category === "string" ? category.trim() || null : null,
      image: typeof image === "string" ? image.trim() || null : null,
      rating: ratingPayload,
      stok: numericStok,
    });

    return withCors(
      request,
      NextResponse.json(
        {
          message: "Produk berhasil ditambahkan",
          data: createdProduct,
        },
        { status: 201 }
      )
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Format JSON pada body tidak valid" },
          { status: 400 }
        )
      );
    }

    console.error("Error creating product:", error);
    return withCors(
      request,
      NextResponse.json(
        { message: "Gagal menambahkan produk" },
        { status: 500 }
      )
    );
  }
}