import { Search } from "lucide-react";
export default function SearchBar({ value, onChange, onSubmit }) {
  return (
    <form onSubmit={onSubmit} className="search-shell">
      <Search size={20} className="text-slate-400" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search by title, author, or course..."
        aria-label="Search books"
      />
      <button className="btn btn-primary" type="submit">
        Search
      </button>
    </form>
  );
}
