import { Router } from "express";
import { query } from "../db.js";
import { requireSeller } from "../middleware/auth.js";
import { formatOrder } from "../utils/validation.js";

const router = Router();

router.get("/dashboard", requireSeller, async (req, res, next) => {
  try {
    const [booksAgg, ordersAgg, recentRes] = await Promise.all([
      query(
        `SELECT COUNT(*)::int AS total_listings,
                COALESCE(SUM(stock), 0)::int AS available_stock
         FROM books
         WHERE seller_id = $1`,
        [req.user.id],
      ),
      query(
        `SELECT COUNT(*) FILTER (WHERE status <> 'Cancelled')::int AS total_orders,
                COUNT(*) FILTER (WHERE status = 'Pending')::int AS pending_orders,
                COUNT(*) FILTER (WHERE status = 'Accepted')::int AS accepted_orders,
                COUNT(*) FILTER (WHERE status = 'Completed')::int AS completed_orders,
                COUNT(*) FILTER (WHERE status = 'Cancelled')::int AS cancelled_orders,
                COALESCE(SUM(total) FILTER (WHERE status <> 'Cancelled'), 0)::numeric(12,2) AS total_sales,
                COALESCE(SUM(total) FILTER (WHERE status = 'Completed'), 0)::numeric(12,2) AS completed_sales
         FROM orders
         WHERE seller_id = $1`,
        [req.user.id],
      ),
      query(
        `SELECT o.id, o.order_code, o.book_id, o.buyer_id, o.seller_id,
                o.title_snapshot, o.image_snapshot, o.unit_price, o.quantity, o.total,
                o.status, o.created_at, o.updated_at,
                buyer.name AS buyer_name,
                seller.name AS seller_name
         FROM orders o
         JOIN users buyer ON buyer.id = o.buyer_id
         JOIN users seller ON seller.id = o.seller_id
         WHERE o.seller_id = $1
         ORDER BY o.created_at DESC
         LIMIT 5`,
        [req.user.id],
      ),
    ]);

    const b = booksAgg.rows[0];
    const o = ordersAgg.rows[0];

    res.json({
      stats: {
        totalListings: b.total_listings,
        availableStock: b.available_stock,
        totalOrders: o.total_orders,
        pendingOrders: o.pending_orders,
        acceptedOrders: o.accepted_orders,
        completedOrders: o.completed_orders,
        cancelledOrders: o.cancelled_orders,
        totalSales: Number(o.total_sales),
        completedSales: Number(o.completed_sales),
        recentOrders: recentRes.rows.map(formatOrder),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
