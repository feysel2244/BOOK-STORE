import { Link } from "react-router";
import { ArrowRight, CircleAlert, CircleCheck } from "lucide-react";
import { formatPrice } from "../utils/validation";

export default function BookCard({ book }) {
  const inStock = book.stock > 0;
  return (
    <article className="book-card">
      <Link to={`/books/${book.id}`} className="book-cover-wrap">
        <img src={book.image} alt={`${book.title} cover`} className="book-cover" />
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="tag">{book.condition}</span>
          {inStock ? (
            <span className="flex items-center gap-1 text-xs font-medium text-emerald-700">
              <CircleCheck size={13} /> {book.stock} available
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs font-medium text-amber-700">
              <CircleAlert size={13} /> Sold out
            </span>
          )}
        </div>
        <Link
          to={`/books/${book.id}`}
          className="line-clamp-2 font-semibold leading-snug text-slate-900 hover:text-blue-700"
        >
          {book.title}
        </Link>
        <p className="mt-1 text-sm text-slate-500">{book.author}</p>
        <div className="mt-auto flex items-end justify-between pt-4">
          <div>
            <p className="text-xl font-bold text-slate-950">{formatPrice(book.price)}</p>
            <p className="text-xs text-slate-500">by {book.sellerName}</p>
          </div>
          <Link to={`/books/${book.id}`} aria-label={`View ${book.title}`} className="icon-button">
            <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    </article>
  );
}
