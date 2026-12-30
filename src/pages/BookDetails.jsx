import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import BookCard from "../components/BookCard";
import { useMarketplace } from "../context/MarketplaceContext";
import { useAuth } from "../context/AuthContext";
import { getBookById } from "../services/booksApi";
import { formatPrice } from "../utils/validation";

export default function BookDetails() {
  const { id } = useParams();
  const { books, loading: listLoading, placeOrder } = useMarketplace();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [fetchedBook, setFetchedBook] = useState(null);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [ordered, setOrdered] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const fromList = books.find((item) => String(item.id) === String(id));
  const book = fromList || fetchedBook;

  useEffect(() => {
    setOrdered(false);
    setQuantity(1);
    setError("");
    if (fromList || listLoading) return;

    let active = true;
    setFetchLoading(true);
    getBookById(id)
      .then((item) => {
        if (active) setFetchedBook(item);
      })
      .catch(() => {
        if (active) setFetchedBook(null);
      })
      .finally(() => {
        if (active) setFetchLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, fromList, listLoading]);

  if (listLoading || fetchLoading) {
    return <main className="container py-20 text-center text-slate-500">Loading book details…</main>;
  }

  if (!book) {
    return (
      <main className="container py-20 text-center">
        <h1 className="text-2xl font-bold">Book not found</h1>
        <p className="mt-2 text-slate-500">This listing may have been removed by the seller.</p>
        <Link to="/" className="btn btn-primary mt-5">
          Back to marketplace
        </Link>
      </main>
    );
  }

  const isOwnListing = user && String(user.id) === String(book.sellerId);
  const maxQty = Math.max(1, book.stock);

  const buy = async () => {
    setError("");
    if (!user) return navigate("/login", { state: { from: `/books/${id}` } });
    setSubmitting(true);
    try {
      await placeOrder({ bookId: book.id, quantity });
      setOrdered(true);
    } catch (err) {
      setError(err.message || "Could not place your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const related = books
    .filter((item) => item.category === book.category && String(item.id) !== String(book.id))
    .slice(0, 3);

  return (
    <main className="container py-8 sm:py-12">
      <Link
        to="/"
        className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-700"
      >
        <ArrowLeft size={17} /> Back to marketplace
      </Link>
      <div className="grid gap-9 lg:grid-cols-[.8fr_1.2fr]">
        <div className="flex min-h-[430px] items-center justify-center rounded-3xl bg-slate-100 p-10">
          <img
            src={book.image}
            alt={`${book.title} cover`}
            className="max-h-[480px] w-auto rounded-md shadow-2xl"
          />
        </div>
        <div className="py-2">
          <div className="mb-4 flex flex-wrap gap-2">
            <span className="tag">{book.category}</span>
            <span className="tag">{book.condition}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            {book.title}
          </h1>
          <p className="mt-2 text-lg text-slate-500">by {book.author}</p>
          <p className="mt-7 text-4xl font-bold text-slate-950">{formatPrice(book.price)}</p>
          <div className="my-7 border-y border-slate-200 py-6">
            <h2 className="font-semibold text-slate-900">About this book</h2>
            <p className="mt-2 leading-7 text-slate-600">{book.description}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="info-box">
              <CheckCircle2
                size={19}
                className={book.stock > 0 ? "text-emerald-600" : "text-amber-600"}
              />
              <div>
                <span>Availability</span>
                <strong>
                  {book.stock > 0
                    ? `${book.stock} cop${book.stock === 1 ? "y" : "ies"} in stock`
                    : "Out of stock"}
                </strong>
              </div>
            </div>
            <div className="info-box">
              <UserRound size={19} className="text-blue-600" />
              <div>
                <span>Seller</span>
                <strong>{book.sellerName}</strong>
              </div>
            </div>
            <div className="info-box">
              <MapPin size={19} className="text-blue-600" />
              <div>
                <span>Exchange</span>
                <strong>On campus</strong>
              </div>
            </div>
            <div className="info-box">
              <ShieldCheck size={19} className="text-blue-600" />
              <div>
                <span>Buyer protection</span>
                <strong>Order tracked</strong>
              </div>
            </div>
          </div>
          {error && <p className="form-error-box mt-6">{error}</p>}
          {ordered ? (
            <div className="mt-7 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="font-semibold text-emerald-800">Order placed successfully</p>
              <p className="mt-1 text-sm text-emerald-700">
                The seller has been notified. Track it from your orders page.
              </p>
              <Link to="/orders" className="btn btn-primary mt-4">
                View my orders
              </Link>
            </div>
          ) : isOwnListing ? (
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-5">
              <p className="text-sm font-medium text-blue-900">
                This is your listing. You can update its price, stock, or details.
              </p>
              <Link to={`/books/${book.id}/edit`} className="btn btn-primary">
                Edit listing
              </Link>
            </div>
          ) : (
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <div className="quantity">
                <button
                  type="button"
                  disabled={!book.stock || quantity <= 1}
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} />
                </button>
                <span>{book.stock ? quantity : 0}</span>
                <button
                  type="button"
                  disabled={!book.stock || quantity >= maxQty}
                  onClick={() => setQuantity(Math.min(maxQty, quantity + 1))}
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>
              <button
                disabled={!book.stock || submitting}
                onClick={buy}
                className="btn btn-primary flex-1 py-3.5"
              >
                <ShoppingBag size={18} />{" "}
                {submitting
                  ? "Placing order…"
                  : book.stock
                    ? `Buy now · ${formatPrice(book.price * quantity)}`
                    : "Out of stock"}
              </button>
            </div>
          )}
        </div>
      </div>
      {!!related.length && (
        <section className="mt-16">
          <div className="section-heading">
            <div>
              <p className="section-kicker">You may also like</p>
              <h2>Related books</h2>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <BookCard key={item.id} book={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
