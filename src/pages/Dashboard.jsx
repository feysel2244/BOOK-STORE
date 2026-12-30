import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  BookOpen,
  ChevronRight,
  DollarSign,
  Edit3,
  PackageCheck,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useMarketplace } from "../context/MarketplaceContext";
import { getSellerDashboard } from "../services/ordersApi";
import { formatPrice } from "../utils/validation";

const statusColors = {
  Pending: "amber",
  Accepted: "blue",
  Completed: "emerald",
  Cancelled: "slate",
};

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const { user } = useAuth();
  const { books, removeBook } = useMarketplace();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const mine = books.filter((book) => String(book.sellerId) === String(user.id));

  const loadDashboard = useCallback(async () => {
    setError("");
    try {
      const stats = await getSellerDashboard();
      setDashboard(stats);
    } catch (err) {
      setError(err.message || "Could not load dashboard metrics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = [
    {
      label: "Total listings",
      value: dashboard?.totalListings ?? mine.length,
      icon: BookOpen,
    },
    {
      label: "Total orders",
      value: loading ? "—" : (dashboard?.totalOrders ?? 0),
      icon: ShoppingBag,
    },
    {
      label: "Total sales",
      value: loading ? "—" : formatPrice(dashboard?.totalSales ?? 0),
      icon: DollarSign,
    },
    {
      label: "Available stock",
      value: dashboard?.availableStock ?? mine.reduce((sum, b) => sum + b.stock, 0),
      icon: PackageCheck,
    },
  ];

  const remove = async (book) => {
    if (!confirm(`Delete “${book.title}”? This cannot be undone.`)) return;
    setError("");
    setDeletingId(book.id);
    try {
      await removeBook(book.id);
      await loadDashboard();
    } catch (err) {
      setError(err.message || "Could not delete listing.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="container py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="section-kicker">Seller workspace</p>
          <h1 className="text-3xl font-bold text-slate-950">
            {getGreeting()}, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-2 text-slate-500">Here’s how your campus shop is doing.</p>
        </div>
        <Link to="/books/new" className="btn btn-primary">
          <Plus size={18} /> Add new book
        </Link>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="flex-none" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div className="stat-card" key={label}>
            <span className="stat-icon">
              <Icon size={20} />
            </span>
            <div>
              <p>{label}</p>
              <strong>{value}</strong>
            </div>
          </div>
        ))}
      </div>

      <section className="panel mt-8 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold">Your listings</h2>
            <p className="text-sm text-slate-500">Manage the books you’re selling.</p>
          </div>
        </div>
        {mine.length ? (
          <div className="divide-y divide-slate-100">
            {mine.map((book) => (
              <div key={book.id} className="listing-row">
                <img src={book.image} alt={`${book.title} cover`} />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/books/${book.id}`}
                    className="font-semibold text-slate-900 hover:text-blue-700"
                  >
                    {book.title}
                  </Link>
                  <p className="mt-1 text-sm text-slate-500">
                    {book.author} · {book.condition}
                  </p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="font-bold">{formatPrice(book.price)}</p>
                  <p className="text-xs text-slate-500">{book.stock} in stock</p>
                </div>
                <div className="flex gap-1">
                  <Link className="icon-button" to={`/books/${book.id}/edit`} aria-label="Edit">
                    <Edit3 size={16} />
                  </Link>
                  <button
                    disabled={deletingId === book.id}
                    onClick={() => remove(book)}
                    className="icon-button danger"
                    aria-label="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-6 py-14 text-center">
            <BookOpen className="mx-auto text-slate-300" size={38} />
            <h3 className="mt-3 font-semibold text-slate-900">No listings yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Publish your first textbook to start reaching campus buyers.
            </p>
            <Link to="/books/new" className="btn btn-primary mt-5">
              <Plus size={16} /> List a book
            </Link>
          </div>
        )}
      </section>

      {dashboard?.recentOrders?.length > 0 && (
        <section className="panel mt-8 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-lg font-semibold">Recent incoming orders</h2>
              <p className="text-sm text-slate-500">
                {dashboard.pendingOrders > 0
                  ? `${dashboard.pendingOrders} pending order${dashboard.pendingOrders === 1 ? "" : "s"} awaiting your response.`
                  : "Latest orders placed for your books."}
              </p>
            </div>
            <Link
              to="/orders"
              className="flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline"
            >
              Manage all <ChevronRight size={16} />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {dashboard.recentOrders.map((order) => (
              <Link key={order.id} to="/orders" className="order-row">
                <img src={order.image} alt="" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{order.title}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {order.orderCode || order.id} · Buyer: {order.buyerName || "Student"} · Qty{" "}
                    {order.quantity}
                  </p>
                </div>
                <p className="hidden font-bold sm:block">{formatPrice(order.total)}</p>
                <span className={`status ${statusColors[order.status] || "slate"}`}>
                  {order.status}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
