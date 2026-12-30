import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import { query, pool } from "./db.js";
import { attachSession, buildOriginChecker } from "./middleware/auth.js";
import authRoutes from "./routes/auth.js";
import booksRoutes from "./routes/books.js";
import ordersRoutes from "./routes/orders.js";
import sellerRoutes from "./routes/seller.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);
const isProd = process.env.NODE_ENV === "production";

const allowedOrigins = (
  process.env.ALLOWED_ORIGINS ||
  "http://localhost:8443,http://127.0.0.1:8443,http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "X-CSRF-Token"],
  }),
);
app.use(express.json({ limit: "256kb" }));
app.use(cookieParser());
app.use(buildOriginChecker(allowedOrigins));
app.use(attachSession);

app.get("/api/health", async (_req, res) => {
  try {
    await query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(503).json({ status: "error", database: "disconnected" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/books", booksRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/seller", sellerRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: "API endpoint not found." });
});

app.use((err, _req, res, _next) => {
  if (err?.message === "Origin not allowed by CORS") {
    return res.status(403).json({ message: "Cross-origin request blocked." });
  }
  console.error("Unhandled API error:", err);
  res.status(err.status || 500).json({
    message: isProd ? "Internal server error." : err.message || "Internal server error.",
  });
});

// Clean up expired sessions periodically
const cleanupInterval = setInterval(() => {
  query("DELETE FROM sessions WHERE expires_at <= NOW()").catch((err) =>
    console.error("Session cleanup failed:", err),
  );
}, 60 * 60 * 1000);
cleanupInterval.unref?.();

const server = app.listen(PORT, () => {
  console.log(`CampusShelf API listening on http://localhost:${PORT}`);
  console.log(`Allowed CORS origins: ${allowedOrigins.join(", ")}`);
});

function shutdown() {
  clearInterval(cleanupInterval);
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
