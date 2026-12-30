import crypto from "node:crypto";
import { query } from "../db.js";
import { formatUser } from "../utils/validation.js";

export const COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "campusshelf_session";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * ONE_DAY_MS;

export function hashToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function cookieOptions(maxAgeMs) {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
    ...(typeof maxAgeMs === "number" ? { maxAge: maxAgeMs } : {}),
  };
}

export async function createSession(userId, { remember = false } = {}) {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(rawToken);
  const csrfToken = crypto.randomBytes(24).toString("base64url");
  const maxAgeMs = remember ? THIRTY_DAYS_MS : ONE_DAY_MS;
  const expiresAt = new Date(Date.now() + maxAgeMs);

  await query(
    `INSERT INTO sessions (user_id, token_hash, csrf_token, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [userId, tokenHash, csrfToken, expiresAt],
  );

  return { rawToken, csrfToken, maxAgeMs, expiresAt };
}

export async function destroySession(rawToken) {
  if (!rawToken) return;
  await query(`DELETE FROM sessions WHERE token_hash = $1`, [hashToken(rawToken)]);
}

export async function attachSession(req, _res, next) {
  try {
    const rawToken = req.cookies?.[COOKIE_NAME];
    if (!rawToken) return next();

    const { rows } = await query(
      `SELECT s.id AS session_id, s.csrf_token, s.expires_at,
              u.id, u.name, u.email, u.role, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
      [hashToken(rawToken)],
    );

    if (rows[0]) {
      req.session = {
        id: rows[0].session_id,
        csrfToken: rows[0].csrf_token,
        expiresAt: rows[0].expires_at,
      };
      req.user = formatUser(rows[0]);
    }
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req, res, next) {
  if (!req.user || !req.session) {
    return res.status(401).json({ message: "Authentication required. Please log in." });
  }
  next();
}

export function requireSeller(req, res, next) {
  if (!req.user || !req.session) {
    return res.status(401).json({ message: "Authentication required. Please log in." });
  }
  if (req.user.role !== "seller") {
    return res.status(403).json({ message: "Seller account required for this action." });
  }
  next();
}

export function requireCsrf(req, res, next) {
  const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
  if (safeMethods.has(req.method)) return next();

  if (!req.session) {
    return res.status(401).json({ message: "Authentication required. Please log in." });
  }

  const provided = req.get("x-csrf-token") || "";
  const expected = req.session.csrfToken || "";

  const providedBuf = Buffer.from(provided);
  const expectedBuf = Buffer.from(expected);

  if (
    !provided ||
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return res.status(403).json({ message: "Invalid or missing CSRF token. Please refresh and try again." });
  }
  next();
}

export function buildOriginChecker(allowedOrigins) {
  const allowedSet = new Set(allowedOrigins);
  return function checkOrigin(req, res, next) {
    const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
    if (safeMethods.has(req.method)) return next();

    const origin = req.get("origin");
    if (origin && !allowedSet.has(origin)) {
      return res.status(403).json({ message: "Cross-origin request blocked." });
    }
    next();
  };
}
