export const VALID_CONDITIONS = ["New", "Like New", "Good", "Fair"];
export const VALID_CATEGORIES = [
  "Computer Science",
  "Mathematics",
  "Engineering",
  "Business",
  "General",
];
export const VALID_ORDER_STATUSES = ["Pending", "Accepted", "Completed", "Cancelled"];

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value) {
  return typeof value === "string" && UUID_REGEX.test(value);
}

export function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isSafeImageUrl(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return /^\/[A-Za-z0-9/_\-.]+$/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function validateBookInput(body, { partial = false, allowZeroStock = false } = {}) {
  const errors = [];
  const data = {};

  const has = (key) => Object.prototype.hasOwnProperty.call(body ?? {}, key);

  if (!partial || has("title")) {
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    if (title.length < 2 || title.length > 200) {
      errors.push("Title must be between 2 and 200 characters.");
    } else {
      data.title = title;
    }
  }

  if (!partial || has("author")) {
    const author = typeof body?.author === "string" ? body.author.trim() : "";
    if (author.length < 2 || author.length > 150) {
      errors.push("Author must be between 2 and 150 characters.");
    } else {
      data.author = author;
    }
  }

  if (!partial || has("price")) {
    const price = Number(body?.price);
    if (!Number.isFinite(price) || price <= 0 || price > 10000) {
      errors.push("Price must be a valid number greater than 0.");
    } else {
      data.price = Math.round(price * 100) / 100;
    }
  }

  if (!partial || has("stock")) {
    const stock = Number(body?.stock);
    const minStock = allowZeroStock ? 0 : 1;
    if (!Number.isInteger(stock) || stock < minStock || stock > 10000) {
      errors.push(`Stock must be a whole number of at least ${minStock}.`);
    } else {
      data.stock = stock;
    }
  }

  if (!partial || has("condition")) {
    const condition = typeof body?.condition === "string" ? body.condition.trim() : "";
    if (!VALID_CONDITIONS.includes(condition)) {
      errors.push(`Condition must be one of: ${VALID_CONDITIONS.join(", ")}.`);
    } else {
      data.condition = condition;
    }
  }

  if (!partial || has("category")) {
    const category = typeof body?.category === "string" ? body.category.trim() : "";
    if (!VALID_CATEGORIES.includes(category)) {
      errors.push(`Category must be one of: ${VALID_CATEGORIES.join(", ")}.`);
    } else {
      data.category = category;
    }
  }

  if (!partial || has("description")) {
    const description = typeof body?.description === "string" ? body.description.trim() : "";
    if (description.length < 20 || description.length > 3000) {
      errors.push("Description must be between 20 and 3000 characters.");
    } else {
      data.description = description;
    }
  }

  if (!partial || has("image")) {
    const image = typeof body?.image === "string" ? body.image.trim() : "";
    if (!isSafeImageUrl(image)) {
      errors.push("Image must be a valid http(s) URL or local /covers/ path.");
    } else {
      data.image = image;
    }
  }

  return { data, errors };
}

export function formatUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

export function formatBook(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    price: Number(row.price),
    stock: Number(row.stock),
    condition: row.condition,
    category: row.category,
    description: row.description,
    image: row.image,
    sellerId: row.seller_id,
    sellerName: row.seller_name ?? "Campus Seller",
    featured: Boolean(row.featured),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function formatOrder(row) {
  if (!row) return null;
  return {
    id: row.id,
    orderCode: row.order_code,
    bookId: row.book_id,
    buyerId: row.buyer_id,
    buyerName: row.buyer_name ?? undefined,
    sellerId: row.seller_id,
    sellerName: row.seller_name ?? undefined,
    title: row.title_snapshot,
    image: row.image_snapshot,
    unitPrice: Number(row.unit_price),
    quantity: Number(row.quantity),
    total: Number(row.total),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
