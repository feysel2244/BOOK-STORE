# CampusShelf — Full-Stack Setup & Backend Integration Guide

CampusShelf now includes a complete **Express 5 + PostgreSQL** backend in `server/` wired directly to the React + Vite frontend.

## 1. Quick Start

### Backend (PostgreSQL + Express API)

1. Make sure PostgreSQL is running (configured via `server/.env`).
2. Install backend dependencies:
   ```bash
   cd server
   npm install
   ```
3. Run database migrations and seed sample data (automatically creates the `campusshelf` database if it does not exist):
   ```bash
   npm run db:setup
   ```
4. Start the API server on `http://localhost:5000`:
   ```bash
   npm run dev
   ```

Or from the project root:
```bash
npm run db:setup
npm run server:dev
```

### Frontend (React + Vite)

1. Confirm `.env` has:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
2. Start the frontend dev server:
   ```bash
   npm run dev
   ```

## 2. Demo Accounts (seeded by `npm run db:seed`)

| Role | Email | Password |
|---|---|---|
| Seller | `alex.seller@campus.edu` | `SellerPass123!` |
| Seller | `nina.seller@campus.edu` | `SellerPass123!` |
| Buyer | `maya.buyer@campus.edu` | `BuyerPass123!` |

New accounts created via `/register` always start as `buyer` (the backend ignores any client-supplied role).

## 3. API Contract

All endpoints are relative to `VITE_API_URL` (`http://localhost:5000/api`):

| Method | Endpoint | Auth / CSRF | Description |
|---|---|---|---|
| GET | `/health` | Public | API and PostgreSQL connection check |
| POST | `/auth/register` | Public | Creates a `buyer` account, starts DB session, returns `{ user, csrfToken }` |
| POST | `/auth/login` | Public | Verifies credentials (`remember` supported), returns `{ user, csrfToken }` |
| GET | `/auth/me` | Auth | Returns current authenticated `{ user, csrfToken }` |
| GET | `/auth/csrf` | Auth | Returns current session `{ csrfToken }` |
| POST | `/auth/logout` | Public/Origin | Deletes DB session and clears cookie |
| GET | `/books` | Public | Lists books (supports `?search=`, `?category=`, `?sort=`) |
| GET | `/books/:id` | Public | Single book details |
| POST | `/books` | Seller + CSRF | Creates a listing (`seller_id` derived from session) |
| PATCH | `/books/:id` | Seller owner + CSRF | Updates editable listing fields |
| DELETE | `/books/:id` | Seller owner + CSRF | Deletes seller's own listing |
| POST | `/orders` | Auth + CSRF | Transactional order placement (`SELECT ... FOR UPDATE`, atomic stock decrement) |
| GET | `/orders/my-orders` | Auth | Returns buyer purchases or seller incoming sales (`?scope=purchases` for sellers) |
| PATCH | `/orders/:id/status` | Owner + CSRF | Validated status transitions; restores stock on `Cancelled` |
| GET | `/seller/dashboard` | Seller | Live metrics (`totalListings`, `availableStock`, `totalOrders`, `pendingOrders`, `totalSales`, `completedSales`, `recentOrders`) |

## 4. Security Architecture

- **DB-backed HttpOnly session cookies** (`campusshelf_session`): opaque 256-bit random tokens stored as SHA-256 hashes in PostgreSQL `sessions`. Logout immediately invalidates the session server-side.
- **CSRF protection**: per-session token sent via `X-CSRF-Token` header and verified with `crypto.timingSafeEqual` on all authenticated state-changing requests.
- **Origin allowlist & CORS**: explicit `ALLOWED_ORIGINS` with `credentials: true` and server-side origin checks on mutating requests.
- **Rate limiting & headers**: `helmet` security headers and `express-rate-limit` on `/auth/login` and `/auth/register`.
- **Server-side authorization & integrity**: role, ownership, price totals, and stock checks are strictly enforced inside PostgreSQL parameterized queries and transactions.
