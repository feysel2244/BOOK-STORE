import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, Image as ImageIcon, Save } from "lucide-react";
import { useMarketplace } from "../context/MarketplaceContext";
import { useAuth } from "../context/AuthContext";
import { getBookById } from "../services/booksApi";
import { validateBook } from "../utils/validation";
import { Field } from "./Login";

const empty = {
  title: "",
  author: "",
  price: "",
  stock: "1",
  description: "",
  condition: "Good",
  category: "General",
  image: "",
};

export default function BookForm({ edit = false }) {
  const { id } = useParams();
  const { books, loading: listLoading, addBook, editBook } = useMarketplace();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [loadingBook, setLoadingBook] = useState(edit);
  const [notAllowed, setNotAllowed] = useState("");

  useEffect(() => {
    if (!edit) {
      setLoadingBook(false);
      return;
    }

    const applyBook = (book) => {
      if (!book) {
        setNotAllowed("Book not found.");
        return;
      }
      if (user && String(book.sellerId) !== String(user.id)) {
        setNotAllowed("You can only edit your own listings.");
        return;
      }
      setNotAllowed("");
      setValues({
        title: book.title,
        author: book.author,
        price: String(book.price),
        stock: String(book.stock),
        description: book.description,
        condition: book.condition,
        category: book.category,
        image: book.image,
      });
    };

    const existing = books.find((b) => String(b.id) === String(id));
    if (existing) {
      applyBook(existing);
      setLoadingBook(false);
      return;
    }

    if (listLoading) return;

    let active = true;
    setLoadingBook(true);
    getBookById(id)
      .then((book) => {
        if (active) applyBook(book);
      })
      .catch(() => {
        if (active) setNotAllowed("Book not found.");
      })
      .finally(() => {
        if (active) setLoadingBook(false);
      });

    return () => {
      active = false;
    };
  }, [edit, id, books, listLoading, user]);

  const set = (key) => (e) => {
    setValues((prev) => ({ ...prev, [key]: e.target.value }));
    if (errors[key] || errors.form) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        delete next.form;
        return next;
      });
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = validateBook(values, { edit });
    if (Object.keys(next).length) return setErrors(next);

    setSubmitting(true);
    try {
      const data = {
        ...values,
        price: Number(values.price),
        stock: Number(values.stock),
      };
      if (edit) await editBook(id, data);
      else await addBook(data);
      navigate("/dashboard");
    } catch (err) {
      setErrors({ form: err.message || "Could not save listing. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingBook) {
    return <main className="container max-w-4xl py-16 text-center text-slate-500">Loading listing…</main>;
  }

  if (notAllowed) {
    return (
      <main className="container max-w-4xl py-16 text-center">
        <h1 className="text-2xl font-bold">{notAllowed}</h1>
        <Link to="/dashboard" className="btn btn-primary mt-6">
          Back to dashboard
        </Link>
      </main>
    );
  }

  return (
    <main className="container max-w-4xl py-10">
      <Link
        to="/dashboard"
        className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-700"
      >
        <ArrowLeft size={17} /> Back to dashboard
      </Link>
      <div className="mb-7">
        <p className="section-kicker">Seller workspace</p>
        <h1 className="text-3xl font-bold">{edit ? "Edit listing" : "List a book"}</h1>
        <p className="mt-2 text-slate-500">
          {edit
            ? "Update the details buyers see."
            : "Add clear details to help your book sell faster."}
        </p>
      </div>
      <form onSubmit={submit} className="panel p-5 sm:p-8">
        {errors.form && <p className="form-error-box mb-5">{errors.form}</p>}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Book title" error={errors.title}>
            <input
              value={values.title}
              onChange={set("title")}
              placeholder="e.g. Introduction to Algorithms"
            />
          </Field>
          <Field label="Author" error={errors.author}>
            <input value={values.author} onChange={set("author")} placeholder="Author name" />
          </Field>
          <Field label="Price ($)" error={errors.price}>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={values.price}
              onChange={set("price")}
              placeholder="35.00"
            />
          </Field>
          <Field label="Stock quantity" error={errors.stock}>
            <input
              type="number"
              min={edit ? "0" : "1"}
              step="1"
              value={values.stock}
              onChange={set("stock")}
            />
          </Field>
          <Field label="Condition">
            <select value={values.condition} onChange={set("condition")}>
              <option>New</option>
              <option>Like New</option>
              <option>Good</option>
              <option>Fair</option>
            </select>
          </Field>
          <Field label="Category">
            <select value={values.category} onChange={set("category")}>
              <option>Computer Science</option>
              <option>Mathematics</option>
              <option>Engineering</option>
              <option>Business</option>
              <option>General</option>
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description" error={errors.description}>
              <textarea
                rows="5"
                value={values.description}
                onChange={set("description")}
                placeholder="Describe the book's condition, edition, and any notes or highlighting..."
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Book image URL" error={errors.image}>
              <div className="relative">
                <ImageIcon size={18} className="absolute left-3 top-3 text-slate-400" />
                <input
                  className="pl-10"
                  value={values.image}
                  onChange={set("image")}
                  placeholder="https://example.com/book-cover.jpg or /covers/algorithms.svg"
                />
              </div>
            </Field>
          </div>
        </div>
        {values.image && (
          <div className="mt-5 flex items-center gap-4 rounded-xl bg-slate-50 p-3">
            <img
              src={values.image}
              onError={(e) => (e.currentTarget.style.display = "none")}
              onLoad={(e) => (e.currentTarget.style.display = "block")}
              className="h-20 w-14 rounded object-cover"
              alt="Book preview"
            />
            <div>
              <p className="text-sm font-semibold">Cover preview</p>
              <p className="text-xs text-slate-500">
                This is how the image will appear in your listing.
              </p>
            </div>
          </div>
        )}
        <div className="mt-7 flex justify-end gap-3 border-t border-slate-100 pt-6">
          <Link to="/dashboard" className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={submitting} className="btn btn-primary">
            <Save size={17} />{" "}
            {submitting ? "Saving…" : edit ? "Save changes" : "Publish listing"}
          </button>
        </div>
      </form>
    </main>
  );
}
