import { BookOpen } from "lucide-react";
export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="container flex flex-col items-center justify-between gap-4 py-7 text-sm text-slate-500 sm:flex-row">
        <div className="flex items-center gap-2 font-semibold text-slate-700">
          <BookOpen size={18} /> CampusShelf
        </div>
        <p>Making textbooks more affordable, one student at a time.</p>
        <p>© 2026 CampusShelf</p>
      </div>
    </footer>
  );
}
