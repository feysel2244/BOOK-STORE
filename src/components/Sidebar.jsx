import { LayoutGrid } from "lucide-react";
const categories = [
  "All books",
  "Computer Science",
  "Mathematics",
  "Engineering",
  "Business",
  "General",
];
export default function Sidebar({ category, onChange }) {
  return (
    <aside className="panel h-fit p-4">
      <div className="mb-3 flex items-center gap-2 font-semibold">
        <LayoutGrid size={18} /> Categories
      </div>
      <div className="space-y-1">
        {categories.map((item) => (
          <button
            key={item}
            onClick={() => onChange(item)}
            className={`category-button ${category === item ? "selected" : ""}`}
          >
            {item}
          </button>
        ))}
      </div>
    </aside>
  );
}
