import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { query } from "../db.js";
import {
  COOKIE_NAME,
  cookieOptions,
  createSession,
  destroySession,
  requireAuth,
} from "../middleware/auth.js";
import { formatUser, isValidEmail } from "../utils/validation.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many authentication attempts. Please try again later." },
});

router.post("/register", authLimiter, async (req, res, next) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({ message: "Full name must be between 2 and 100 characters." });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: "Enter a valid university email address." });
    }
    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const existing = await query("SELECT id FROM users WHERE email = $1", [email]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    // Role is always assigned server-side as 'buyer'; never trust client role input.
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'buyer')
       RETURNING id, name, email, role, created_at`,
      [name, email, passwordHash],
    );

    const user = formatUser(rows[0]);
    const session = await createSession(user.id, { remember: false });

    res.cookie(COOKIE_NAME, session.rawToken, cookieOptions(session.maxAgeMs));
    return res.status(201).json({ user, csrfToken: session.csrfToken });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    next(err);
  }
});

router.post("/login", authLimiter, async (req, res, next) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const remember = Boolean(req.body?.remember);

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ message: "Enter a valid email and password." });
    }

    const { rows } = await query(
      `SELECT id, name, email, password_hash, role, created_at
       FROM users WHERE email = $1`,
      [email],
    );

    const record = rows[0];
    if (!record) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const valid = await bcrypt.compare(password, record.password_hash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const user = formatUser(record);
    const session = await createSession(user.id, { remember });

    res.cookie(COOKIE_NAME, session.rawToken, cookieOptions(session.maxAgeMs));
    return res.json({ user, csrfToken: session.csrfToken });
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user, csrfToken: req.session.csrfToken });
});

router.get("/csrf", requireAuth, (req, res) => {
  res.json({ csrfToken: req.session.csrfToken });
});

router.post("/logout", async (req, res, next) => {
  try {
    const rawToken = req.cookies?.[COOKIE_NAME];
    await destroySession(rawToken);
    res.clearCookie(COOKIE_NAME, cookieOptions());
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
