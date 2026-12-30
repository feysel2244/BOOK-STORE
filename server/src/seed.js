import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { pool, query } from "./db.js";

dotenv.config();

const USERS = [
  {
    name: "Alex Rivera",
    email: "alex.seller@campus.edu",
    password: "SellerPass123!",
    role: "seller",
  },
  {
    name: "Nina Patel",
    email: "nina.seller@campus.edu",
    password: "SellerPass123!",
    role: "seller",
  },
  {
    name: "Maya Chen",
    email: "maya.buyer@campus.edu",
    password: "BuyerPass123!",
    role: "buyer",
  },
];

const BOOKS = [
  {
    title: "Introduction to Algorithms",
    author: "Thomas H. Cormen",
    price: 42.0,
    stock: 4,
    condition: "Like New",
    category: "Computer Science",
    description:
      "Clean fourth edition copy used for CS 301. No torn pages, crisp binding, and only light pencil notes in chapter 3.",
    image: "/covers/algorithms.svg",
    sellerEmail: "alex.seller@campus.edu",
    featured: true,
  },
  {
    title: "Clean Code",
    author: "Robert C. Martin",
    price: 26.5,
    stock: 3,
    condition: "Good",
    category: "Computer Science",
    description:
      "Essential software engineering handbook for capstone and systems courses. Minor shelf wear on the corners, interior completely clean.",
    image: "/covers/clean-code.svg",
    sellerEmail: "alex.seller@campus.edu",
    featured: true,
  },
  {
    title: "Linear Algebra Done Right",
    author: "Sheldon Axler",
    price: 31.0,
    stock: 5,
    condition: "New",
    category: "Mathematics",
    description:
      "Unused paperback bought as a spare for MATH 240. Covers vector spaces, eigenvalues, and inner product spaces clearly.",
    image: "/covers/linear-algebra.svg",
    sellerEmail: "nina.seller@campus.edu",
    featured: true,
  },
  {
    title: "Calculus: Early Transcendentals",
    author: "James Stewart",
    price: 48.0,
    stock: 2,
    condition: "Good",
    category: "Mathematics",
    description:
      "Solid hardcover textbook for Calc I–III sequence. Includes neatly organized formula bookmark tabs; no access code included.",
    image: "/covers/calculus.svg",
    sellerEmail: "nina.seller@campus.edu",
    featured: false,
  },
  {
    title: "Engineering Mechanics: Statics",
    author: "R. C. Hibbeler",
    price: 38.0,
    stock: 3,
    condition: "Fair",
    category: "Engineering",
    description:
      "Used for two semesters of ME 201. Highlighting in equilibrium chapters and slight crease on cover, fully readable and intact.",
    image: "/covers/statics.svg",
    sellerEmail: "alex.seller@campus.edu",
    featured: false,
  },
  {
    title: "Fundamentals of Electric Circuits",
    author: "Charles Alexander",
    price: 34.5,
    stock: 2,
    condition: "Like New",
    category: "Engineering",
    description:
      "Barely opened EE 105 textbook with clean practice problem sets and diagrams. Ready for on-campus pickup near Engineering Hall.",
    image: "/covers/circuits.svg",
    sellerEmail: "nina.seller@campus.edu",
    featured: false,
  },
  {
    title: "Principles of Corporate Finance",
    author: "Richard Brealey",
    price: 39.0,
    stock: 4,
    condition: "Good",
    category: "Business",
    description:
      "Great condition finance textbook for FIN 310. Includes clean valuation tables and case study notes on sticky flags.",
    image: "/covers/finance.svg",
    sellerEmail: "alex.seller@campus.edu",
    featured: false,
  },
  {
    title: "Financial Accounting Essentials",
    author: "Robert Libby",
    price: 29.0,
    stock: 6,
    condition: "Like New",
    category: "Business",
    description:
      "Slightly used accounting text from ACCT 201. Pages are crisp and unmarked—ideal for midterm prep.",
    image: "/covers/accounting.svg",
    sellerEmail: "nina.seller@campus.edu",
    featured: false,
  },
  {
    title: "The Elements of Academic Writing",
    author: "Strunk & White",
    price: 12.0,
    stock: 8,
    condition: "New",
    category: "General",
    description:
      "Compact pocket guide recommended across all freshman writing seminars. Crisp unread copy ready for immediate pickup.",
    image: "/covers/writing.svg",
    sellerEmail: "alex.seller@campus.edu",
    featured: false,
  },
  {
    title: "Operating System Concepts",
    author: "Abraham Silberschatz",
    price: 44.0,
    stock: 2,
    condition: "Good",
    category: "Computer Science",
    description:
      "Classic Dinosaur Book covering scheduling, memory, concurrency, and file systems. Very helpful for CS 410 exams.",
    image: "/covers/os-concepts.svg",
    sellerEmail: "nina.seller@campus.edu",
    featured: false,
  },
];

async function seed() {
  const userIds = new Map();

  for (const u of USERS) {
    const hash = await bcrypt.hash(u.password, 10);
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET name = users.name
       RETURNING id, email`,
      [u.name, u.email.toLowerCase(), hash, u.role],
    );
    userIds.set(u.email, rows[0].id);
  }

  const bookMap = new Map();
  for (const b of BOOKS) {
    const sellerId = userIds.get(b.sellerEmail);
    const existing = await query(
      `SELECT id FROM books WHERE title = $1 AND seller_id = $2 LIMIT 1`,
      [b.title, sellerId],
    );
    if (existing.rows[0]) {
      bookMap.set(b.title, existing.rows[0].id);
      continue;
    }

    const { rows } = await query(
      `INSERT INTO books
        (title, author, price, stock, condition, category, description, image, seller_id, featured)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [
        b.title,
        b.author,
        b.price,
        b.stock,
        b.condition,
        b.category,
        b.description,
        b.image,
        sellerId,
        b.featured,
      ],
    );
    bookMap.set(b.title, rows[0].id);
  }

  // Seed a few sample orders only if orders table is empty
  const orderCount = await query(`SELECT COUNT(*)::int AS count FROM orders`);
  if (orderCount.rows[0].count === 0) {
    const buyerId = userIds.get("maya.buyer@campus.edu");
    const alexId = userIds.get("alex.seller@campus.edu");
    const ninaId = userIds.get("nina.seller@campus.edu");

    const sampleOrders = [
      {
        title: "Introduction to Algorithms",
        image: "/covers/algorithms.svg",
        sellerId: alexId,
        unitPrice: 42.0,
        quantity: 1,
        status: "Completed",
        daysAgo: 9,
      },
      {
        title: "Clean Code",
        image: "/covers/clean-code.svg",
        sellerId: alexId,
        unitPrice: 26.5,
        quantity: 2,
        status: "Accepted",
        daysAgo: 3,
      },
      {
        title: "Principles of Corporate Finance",
        image: "/covers/finance.svg",
        sellerId: alexId,
        unitPrice: 39.0,
        quantity: 1,
        status: "Pending",
        daysAgo: 1,
      },
      {
        title: "Linear Algebra Done Right",
        image: "/covers/linear-algebra.svg",
        sellerId: ninaId,
        unitPrice: 31.0,
        quantity: 1,
        status: "Completed",
        daysAgo: 6,
      },
    ];

    for (const o of sampleOrders) {
      await query(
        `INSERT INTO orders
          (book_id, buyer_id, seller_id, title_snapshot, image_snapshot, unit_price, quantity, total, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW() - make_interval(days => $10))`,
        [
          bookMap.get(o.title) ?? null,
          buyerId,
          o.sellerId,
          o.title,
          o.image,
          o.unitPrice,
          o.quantity,
          o.unitPrice * o.quantity,
          o.status,
          o.daysAgo,
        ],
      );
    }
    console.log(`Seeded ${sampleOrders.length} sample orders.`);
  }

  console.log("Seed complete.");
  console.log("Demo accounts:");
  console.log("  Seller: alex.seller@campus.edu / SellerPass123!");
  console.log("  Seller: nina.seller@campus.edu / SellerPass123!");
  console.log("  Buyer : maya.buyer@campus.edu  / BuyerPass123!");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
