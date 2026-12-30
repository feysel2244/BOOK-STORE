import { Router } from "express";
import { query } from "../db.js";
import { requireCsrf, requireSeller } from "../middleware/auth.js";
import { formatBook, isValidUuid, validateBookInput } from "../utils/validation.js";

const router = Router();

const BOOK_SELECT = `
  SELECT b.id, b.title, b.author, b.price, b.stock, b.condition, b.category,
         b.description, b.image, b.seller_id, b.featured, b.created_at, b.updated_at,
         u.name AS seller_name
  FROM books b
  JOIN users u ON u.id = b.seller_id
`;

router.get("/", async (req, res, next) => {
  try {
    const conditions = [];
    const params = [];

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (search) {
      params.push(`%${search}%`);
      conditions.push(
        `(b.title ILIKE $${params.length} OR b.author ILIKE $${params.length} OR b.category ILIKE $${params.length})`,
      );
    }

    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
    if (category && category !== "All books") {
      params.push(category);
      conditions.push(`b.category = $${params.length}`);
    }

    let orderBy = "b.created_at DESC";
    if (req.query.sort === "low") orderBy = "b.price ASC, b.created_at DESC";
    else if (req.query.sort === "high") orderBy = "b.price DESC, b.created_at DESC";

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await query(`${BOOK_SELECT} ${whereClause} ORDER BY ${orderBy}`, params);
    res.json({ books: rows.map(formatBook) });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ message: "Invalid book ID." });
    }
    const { rows } = await query(`${BOOK_SELECT} WHERE b.id = $1`, [req.params.id]);
    if (!rows[0]) {
      return res.status(404).json({ message: "Book not found." });
    }
    res.json({ book: formatBook(rows[0]) });
  } catch (err) {
    next(err);
  }
});

router.post("/", requireSeller, requireCsrf, async (req, res, next) => {
  try {
    const { data, errors } = validateBookInput(req.body, { partial: false, allowZeroStock: false });
    if (errors.length) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const { rows } = await query(
      `INSERT INTO books
        (title, author, price, stock, condition, category, description, image, seller_id, featured)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, FALSE)
       RETURNING id`,
      [
        data.title,
        data.author,
        data.price,
        data.stock,
        data.condition,
        data.category,
        data.description,
        data.image,
        req.user.id,
      ],
    );

    const created = await query(`${BOOK_SELECT} WHERE b.id = $1`, [rows[0].id]);
    res.status(201).json({ book: formatBook(created.rows[0]) });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", requireSeller, requireCsrf, async (req, res, next) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ message: "Invalid book ID." });
    }

    const existing = await query("SELECT seller_id FROM books WHERE id = $1", [req.params.id]);
    if (!existing.rows[0]) {
      return res.status(404).json({ message: "Book not found." });
    }
    if (existing.rows[0].seller_id !== req.user.id) {
      return res.status(403).json({ message: "You can only edit your own listings." });
    }

    const { data, errors } = validateBookInput(req.body, { partial: true, allowZeroStock: true });
    if (errors.length) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const entries = Object.entries(data);
    if (!entries.length) {
      return res.status(400).json({ message: "No editable fields provided." });
    }

    const setClauses = entries.map(([col], i) => `${col} = $${i + 1}`);
    const values = entries.map(([, val]) => val);
    values.push(req.params.id);

    await query(
      `UPDATE books
       SET ${setClauses.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length}`,
      values,
    );

    const updated = await query(`${BOOK_SELECT} WHERE b.id = $1`, [req.params.id]);
    res.json({ book: formatBook(updated.rows[0]) });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", requireSeller, requireCsrf, async (req, res, next) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ message: "Invalid book ID." });
    }

    const existing = await query("SELECT seller_id FROM books WHERE id = $1", [req.params.id]);
    if (!existing.rows[0]) {
      return res.status(404).json({ message: "Book not found." });
    }
    if (existing.rows[0].seller_id !== req.user.id) {
      return res.status(403).json({ message: "You can only delete your own listings." });
    }

    await query("DELETE FROM books WHERE id = $1", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
