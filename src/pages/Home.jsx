import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookMarked,
  GraduationCap,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import BookCard from "../components/BookCard";
import SearchBar from "../components/SearchBar";
import Sidebar from "../components/Sidebar";
import { useMarketplace } from "../context/MarketplaceContext";

export default function Home() {
  const { books, loading, error, refreshBooks } = useMarketplace();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All books");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const featured = useMemo(() => books.filter((book) => book.featured), [books]);

  const filtered = useMemo(
    () =>
      books
        .filter((book) => {
          const term = search.toLowerCase();
          return (
            (!term ||
              `${book.title} ${book.author} ${book.category}`.toLowerCase().includes(term)) &&
            (category === "All books" || book.category === category)
          );
        })
        .sort((a, b) =>
          sort === "low"
            ? a.price - b.price
            : sort === "high"
              ? b.price - a.price
              : new Date(b.createdAt) - new Date(a.createdAt),
        ),
    [books, search, category, sort],
  );

  const shown = filtered.slice((page - 1) * 6, page * 6);
  const pages = Math.max(1, Math.ceil(filtered.length / 6));

  const updateCategory = (value) => {
    setCategory(value);
    setPage(1);
  };

  return (
    <>
      <section className="hero">
        <div className="container relative grid items-center gap-10 py-14 lg:grid-cols-[1.15fr_.85fr] lg:py-18">
          <div className="relative z-10">
            <span className="eyebrow">
              <GraduationCap size={15} /> Built for your campus
            </span>
            <h1>
              Great books.
              <br />
              <span>Better prices.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
              Buy and sell textbooks directly with students at your university. Save money, skip
              shipping, and keep books in the campus community.
            </p>
            <div className="mt-8 max-w-2xl">
              <SearchBar
                value={query}
                onChange={setQuery}
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearch(query.trim());
                  setPage(1);
                  document.getElementById("marketplace")?.scrollIntoView({ behavior: "smooth" });
                }}
              />
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300">
              <span className="flex items-center gap-2">
                <ShieldCheck size={17} /> Student-to-student
              </span>
              <span className="flex items-center gap-2">
                <BookMarked size={17} />{" "}
                {books.length ? `${books.length} books available now` : "Campus textbook exchange"}
              </span>
            </div>
          </div>
          <div className="relative hidden h-80 overflow-hidden rounded-3xl border border-white/10 lg:block">
            <img
              className="h-full w-full object-cover"
              src="https://images.unsplash.com/photo-1741699428220-65f37f3fbbcb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixlib=rb-4.1.0&q=80&w=1080"
              alt="Student studying with books in a university library"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08172c]/70 to-transparent" />
            <div className="absolute bottom-5 left-5 rounded-xl bg-white/95 px-4 py-3 shadow-xl">
              <p className="text-xs text-slate-500">Average student savings</p>
              <p className="text-2xl font-bold text-slate-950">Up to 65%</p>
            </div>
          </div>
        </div>
      </section>
      <main id="marketplace" className="container py-12">
        {error && (
          <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3 text-red-800">
              <AlertCircle size={20} className="flex-none" />
              <div>
                <p className="font-semibold">Unable to load books from the server</p>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
            <button
              onClick={() => refreshBooks().catch(() => {})}
              className="btn btn-secondary flex-none"
            >
              <RefreshCw size={16} /> Retry
            </button>
          </div>
        )}
        {!search && category === "All books" && featured.length > 0 && (
          <section className="mb-12">
            <div className="section-heading">
              <div>
                <p className="section-kicker">Handpicked value</p>
                <h2>Featured books</h2>
              </div>
              <span className="hidden items-center gap-1 text-sm font-semibold text-blue-700 sm:flex">
                Updated weekly <ArrowRight size={16} />
              </span>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          </section>
        )}
        <section>
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="section-kicker">Campus marketplace</p>
              <h2>{search ? `Results for “${search}”` : "Recently listed"}</h2>
              <p className="mt-1 text-sm text-slate-500">{filtered.length} books available</p>
            </div>
            <label className="select-wrap">
              <SlidersHorizontal size={16} />
              <span className="sr-only">Sort books</span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
              >
                <option value="newest">Newest first</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
            </label>
          </div>
          <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
            <Sidebar category={category} onChange={updateCategory} />
            <div>
              {loading ? (
                <div className="panel p-10 text-center text-slate-500">
                  Loading the marketplace...
                </div>
              ) : shown.length ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {shown.map((book) => (
                    <BookCard key={book.id} book={book} />
                  ))}
                </div>
              ) : (
                <div className="panel p-10 text-center">
                  <h3 className="font-semibold">No books found</h3>
                  <p className="mt-2 text-sm text-slate-500">Try another search or category.</p>
                  <button
                    onClick={() => {
                      setSearch("");
                      setQuery("");
                      updateCategory("All books");
                    }}
                    className="btn btn-secondary mt-5"
                  >
                    Clear filters
                  </button>
                </div>
              )}
              {pages > 1 && (
                <div className="mt-8 flex justify-center gap-2">
                  {Array.from({ length: pages }, (_, i) => (
                    <button
                      key={i}
                      onClick={() => setPage(i + 1)}
                      className={`page-button ${page === i + 1 ? "active" : ""}`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
