import { Router } from "express";
import { query, withTransaction } from "../db.js";
import { requireAuth, requireCsrf } from "../middleware/auth.js";
import { formatOrder, isValidUuid, VALID_ORDER_STATUSES } from "../utils/validation.js";

const router = Router();

const ORDER_SELECT = `
  SELECT o.id, o.order_code, o.book_id, o.buyer_id, o.seller_id,
         o.title_snapshot, o.image_snapshot, o.unit_price, o.quantity, o.total,
         o.status, o.created_at, o.updated_at,
         buyer.name AS buyer_name,
         seller.name AS seller_name
  FROM orders o
  JOIN users buyer ON buyer.id = o.buyer_id
  JOIN users seller ON seller.id = o.seller_id
`;

const SELLER_TRANSITIONS = {
  Pending: ["Accepted", "Cancelled"],
  Accepted: ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: [],
};

const BUYER_TRANSITIONS = {
  Pending: ["Cancelled"],
  Accepted: [],
  Completed: [],
  Cancelled: [],
};

router.post("/", requireAuth, requireCsrf, async (req, res, next) => {
  try {
    const bookId = req.body?.bookId;
    const quantity = Number(req.body?.quantity ?? 1);

    if (!isValidUuid(bookId)) {
      return res.status(400).json({ message: "Invalid book ID." });
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      return res.status(400).json({ message: "Quantity must be a whole number between 1 and 100." });
    }

    const order = await withTransaction(async (client) => {
      const bookRes = await client.query(
        `SELECT id, title, image, price, stock, seller_id
         FROM books
         WHERE id = $1
         FOR UPDATE`,
        [bookId],
      );
      const book = bookRes.rows[0];
      if (!book) {
        const err = new Error("Book not found.");
        err.status = 404;
        throw err;
      }
      if (book.seller_id === req.user.id) {
        const err = new Error("You cannot purchase your own listing.");
        err.status = 400;
        throw err;
      }
      if (book.stock < quantity) {
        const err = new Error(
          book.stock === 0
            ? "This book is currently out of stock."
            : `Only ${book.stock} cop${book.stock === 1 ? "y is" : "ies are"} available.`,
        );
        err.status = 409;
        throw err;
      }

      const unitPrice = Number(book.price);
      const total = Math.round(unitPrice * quantity * 100) / 100;

      await client.query(
        `UPDATE books SET stock = stock - $1, updated_at = NOW() WHERE id = $2`,
        [quantity, book.id],
      );

      const inserted = await client.query(
        `INSERT INTO orders
          (book_id, buyer_id, seller_id, title_snapshot, image_snapshot, unit_price, quantity, total, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Pending')
         RETURNING id`,
        [book.id, req.user.id, book.seller_id, book.title, book.image, unitPrice, quantity, total],
      );

      const full = await client.query(`${ORDER_SELECT} WHERE o.id = $1`, [inserted.rows[0].id]);
      return formatOrder(full.rows[0]);
    });

    res.status(201).json({ order });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ message: err.message });
    }
    next(err);
  }
});

router.get("/my-orders", requireAuth, async (req, res, next) => {
  try {
    const scope = req.query.scope;
    const isSellerIncoming =
      req.user.role === "seller" && scope !== "purchases";

    const { rows } = await query(
      `${ORDER_SELECT}
       WHERE ${isSellerIncoming ? "o.seller_id = $1" : "o.buyer_id = $1"}
       ORDER BY o.created_at DESC`,
      [req.user.id],
    );

    res.json({ orders: rows.map(formatOrder) });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/status", requireAuth, requireCsrf, async (req, res, next) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ message: "Invalid order ID." });
    }

    const nextStatus = typeof req.body?.status === "string" ? req.body.status.trim() : "";
    if (!VALID_ORDER_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ message: "Invalid order status." });
    }

    const updated = await withTransaction(async (client) => {
      const orderRes = await client.query(
        `SELECT * FROM orders WHERE id = $1 FOR UPDATE`,
        [req.params.id],
      );
      const order = orderRes.rows[0];
      if (!order) {
        const err = new Error("Order not found.");
        err.status = 404;
        throw err;
      }

      const isSeller = order.seller_id === req.user.id;
      const isBuyer = order.buyer_id === req.user.id;
      if (!isSeller && !isBuyer) {
        const err = new Error("You do not have permission to update this order.");
        err.status = 403;
        throw err;
      }

      const allowed = isSeller
        ? SELLER_TRANSITIONS[order.status] ?? []
        : BUYER_TRANSITIONS[order.status] ?? [];

      if (!allowed.includes(nextStatus)) {
        const err = new Error(
          `Cannot change order status from ${order.status} to ${nextStatus}.`,
        );
        err.status = 400;
        throw err;
      }

      await client.query(
        `UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2`,
        [nextStatus, order.id],
      );

      if (nextStatus === "Cancelled" && order.book_id) {
        await client.query(
          `UPDATE books SET stock = stock + $1, updated_at = NOW() WHERE id = $2`,
          [order.quantity, order.book_id],
        );
      }

      const full = await client.query(`${ORDER_SELECT} WHERE o.id = $1`, [order.id]);
      return formatOrder(full.rows[0]);
    });

    res.json({ order: updated });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ message: err.message });
    }
    next(err);
  }
});

export default router;
