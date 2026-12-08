import { NextRequest, NextResponse } from "next/server";
import {
  getProductById,
  updateProduct,
  replaceProduct,
  deleteProduct,
} from "@/db/queries/products";
import { verifyToken, getBearerToken } from "@/lib/jwt";
import { corsOptions, withCors } from "@/lib/cors";

export async function OPTIONS(request: NextRequest) {
  return corsOptions(request);
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = Number(id);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    return withCors(
      request,
      NextResponse.json({ message: "ID produk tidak valid" }, { status: 400 })
    );
  }

  try {
    const product = await getProductById(numericId);

    if (!product) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Produk tidak ditemukan" },
          { status: 404 }
        )
      );
    }

    return withCors(
      request,
      NextResponse.json({ data: product }, { status: 200 })
    );
  } catch (error) {
    console.error("Error fetching product by id:", error);
    return withCors(
      request,
      NextResponse.json(
        { message: "Gagal mengambil detail produk" },
        { status: 500 }
      )
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Autentikasi JWT (Bearer header atau cookie `token`)
    const token =
      getBearerToken(request) || request.cookies.get("token")?.value || null;

    if (!token) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Unauthorized: token tidak ditemukan" },
          { status: 401 }
        )
      );
    }

    const decodedUser = await verifyToken(token);
    if (!decodedUser) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Unauthorized: token tidak valid atau kedaluwarsa" },
          { status: 401 }
        )
      );
    }

    if (decodedUser.role !== "admin") {
      return withCors(
        request,
        NextResponse.json(
          { message: "Forbidden: hanya admin yang boleh mengubah produk" },
          { status: 403 }
        )
      );
    }

    // 2. Validasi parameter `id`
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return withCors(
        request,
        NextResponse.json({ message: "ID produk tidak valid" }, { status: 400 })
      );
    }

    // 3. Cek apakah produk ada
    const existing = await getProductById(numericId);
    if (!existing) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Produk tidak ditemukan" },
          { status: 404 }
        )
      );
    }

    // 4. Parse & validasi partial body
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return withCors(
        request,
        NextResponse.json({ message: "Body JSON tidak valid" }, { status: 400 })
      );
    }

    const updates: {
      product_name?: string;
      price?: number;
      description?: string | null;
      category?: string | null;
      image?: string | null;
      rating?: { rate: number; count: number };
      stok?: number;
    } = {};

    if (body.product_name !== undefined) {
      if (typeof body.product_name !== "string" || !body.product_name.trim()) {
        return withCors(
          request,
          NextResponse.json(
            { message: "product_name tidak boleh kosong" },
            { status: 400 }
          )
        );
      }
      if (body.product_name.trim().length > 100) {
        return withCors(
          request,
          NextResponse.json(
            { message: "product_name maksimal 100 karakter" },
            { status: 400 }
          )
        );
      }
      updates.product_name = body.product_name.trim();
    }

    if (body.price !== undefined) {
      const numericPrice = Number(body.price);
      if (
        body.price === null ||
        body.price === "" ||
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
      updates.price = numericPrice;
    }

    if (body.stok !== undefined) {
      const numericStok = Number(body.stok);
      if (
        body.stok === null ||
        body.stok === "" ||
        !Number.isInteger(numericStok) ||
        numericStok < 0
      ) {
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
      updates.stok = numericStok;
    }

    if (body.description !== undefined) {
      if (body.description !== null && typeof body.description !== "string") {
        return withCors(
          request,
          NextResponse.json(
            { message: "description harus berupa teks atau null" },
            { status: 400 }
          )
        );
      }
      updates.description =
        body.description === null ? null : body.description.trim() || null;
    }

    if (body.category !== undefined) {
      if (body.category !== null && typeof body.category !== "string") {
        return withCors(
          request,
          NextResponse.json(
            { message: "category harus berupa teks atau null" },
            { status: 400 }
          )
        );
      }
      const trimmedCategory =
        body.category === null ? null : body.category.trim() || null;
      if (trimmedCategory && trimmedCategory.length > 100) {
        return withCors(
          request,
          NextResponse.json(
            { message: "category maksimal 100 karakter" },
            { status: 400 }
          )
        );
      }
      updates.category = trimmedCategory;
    }

    if (body.image !== undefined) {
      if (body.image !== null && typeof body.image !== "string") {
        return withCors(
          request,
          NextResponse.json(
            { message: "image harus berupa teks atau null" },
            { status: 400 }
          )
        );
      }
      updates.image = body.image === null ? null : body.image.trim() || null;
    }

    if (body.rating !== undefined) {
      if (typeof body.rating === "number") {
        if (Number.isNaN(body.rating) || body.rating < 0 || body.rating > 5) {
          return withCors(
            request,
            NextResponse.json(
              { message: "rating harus berada di rentang 0 sampai 5" },
              { status: 400 }
            )
          );
        }
        updates.rating = { rate: body.rating, count: 0 };
      } else if (
        body.rating &&
        typeof body.rating === "object" &&
        !Array.isArray(body.rating)
      ) {
        const rateVal =
          body.rating.rate !== undefined ? Number(body.rating.rate) : 0;
        const countVal =
          body.rating.count !== undefined ? Number(body.rating.count) : 0;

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
        updates.rating = { rate: rateVal, count: countVal };
      } else {
        return withCors(
          request,
          NextResponse.json(
            {
              message: "rating harus berupa angka atau objek JSON { rate, count }",
            },
            { status: 400 }
          )
        );
      }
    }

    if (Object.keys(updates).length === 0) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Tidak ada field valid yang dikirim untuk diperbarui" },
          { status: 400 }
        )
      );
    }

    // 5. Simpan perubahan ke database
    const updatedProduct = await updateProduct(numericId, updates);

    return withCors(
      request,
      NextResponse.json(
        {
          message: "Produk berhasil diperbarui",
          data: updatedProduct,
        },
        { status: 200 }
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

    console.error("Error updating product:", error);
    return withCors(
      request,
      NextResponse.json(
        { message: "Gagal memperbarui produk" },
        { status: 500 }
      )
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Autentikasi JWT (Bearer header atau cookie `token`)
    const token =
      getBearerToken(request) || request.cookies.get("token")?.value || null;

    if (!token) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Unauthorized: token tidak ditemukan" },
          { status: 401 }
        )
      );
    }

    const decodedUser = await verifyToken(token);
    if (!decodedUser) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Unauthorized: token tidak valid atau kedaluwarsa" },
          { status: 401 }
        )
      );
    }

    if (decodedUser.role !== "admin") {
      return withCors(
        request,
        NextResponse.json(
          { message: "Forbidden: hanya admin yang boleh mengganti produk" },
          { status: 403 }
        )
      );
    }

    // 2. Validasi parameter `id`
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return withCors(
        request,
        NextResponse.json({ message: "ID produk tidak valid" }, { status: 400 })
      );
    }

    // 3. Cek apakah produk ada
    const existing = await getProductById(numericId);
    if (!existing) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Produk tidak ditemukan" },
          { status: 404 }
        )
      );
    }

    // 4. Parse & validasi payload penuh (PUT)
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return withCors(
        request,
        NextResponse.json({ message: "Body JSON tidak valid" }, { status: 400 })
      );
    }

    const {
      product_name,
      price,
      description,
      category,
      image,
      rating,
      stok,
    } = body;

    if (
      !product_name ||
      typeof product_name !== "string" ||
      !product_name.trim()
    ) {
      return withCors(
        request,
        NextResponse.json(
          { message: "product_name wajib diisi untuk PUT" },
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

    if (category !== undefined && category !== null) {
      if (typeof category !== "string") {
        return withCors(
          request,
          NextResponse.json(
            { message: "category harus berupa teks atau null" },
            { status: 400 }
          )
        );
      }
      if (category.trim().length > 100) {
        return withCors(
          request,
          NextResponse.json(
            { message: "category maksimal 100 karakter" },
            { status: 400 }
          )
        );
      }
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return withCors(
        request,
        NextResponse.json(
          { message: "description harus berupa teks atau null" },
          { status: 400 }
        )
      );
    }

    if (image !== undefined && image !== null && typeof image !== "string") {
      return withCors(
        request,
        NextResponse.json(
          { message: "image harus berupa teks atau null" },
          { status: 400 }
        )
      );
    }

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
              message: "rating harus berupa angka atau objek JSON { rate, count }",
            },
            { status: 400 }
          )
        );
      }
    }

    // 5. Ganti seluruh data produk pada `id` terkait
    const replacedProduct = await replaceProduct(numericId, {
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
          message: "Produk berhasil diperbarui secara penuh",
          data: replacedProduct,
        },
        { status: 200 }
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

    console.error("Error replacing product:", error);
    return withCors(
      request,
      NextResponse.json(
        { message: "Gagal memperbarui produk" },
        { status: 500 }
      )
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Autentikasi JWT (Bearer header atau cookie `token`)
    const token =
      getBearerToken(request) || request.cookies.get("token")?.value || null;

    if (!token) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Unauthorized: token tidak ditemukan" },
          { status: 401 }
        )
      );
    }

    const decodedUser = await verifyToken(token);
    if (!decodedUser) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Unauthorized: token tidak valid atau kedaluwarsa" },
          { status: 401 }
        )
      );
    }

    if (decodedUser.role !== "admin") {
      return withCors(
        request,
        NextResponse.json(
          { message: "Forbidden: hanya admin yang boleh menghapus produk" },
          { status: 403 }
        )
      );
    }

    // 2. Validasi parameter `id`
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return withCors(
        request,
        NextResponse.json({ message: "ID produk tidak valid" }, { status: 400 })
      );
    }

    // 3. Hapus produk berdasarkan `id` dan kembalikan row yang terhapus
    const deletedProduct = await deleteProduct(numericId);
    if (!deletedProduct) {
      return withCors(
        request,
        NextResponse.json(
          { message: "Produk tidak ditemukan" },
          { status: 404 }
        )
      );
    }

    return withCors(
      request,
      NextResponse.json(
        {
          message: "Produk berhasil dihapus",
          data: deletedProduct,
        },
        { status: 200 }
      )
    );
  } catch (error) {
    console.error("Error deleting product:", error);
    return withCors(
      request,
      NextResponse.json(
        { message: "Gagal menghapus produk" },
        { status: 500 }
      )
    );
  }
}