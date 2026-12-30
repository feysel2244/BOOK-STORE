import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import {
  BookOpen,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfile(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setProfile(false);
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const logout = async () => {
    setProfile(false);
    setOpen(false);
    await signOut();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="container flex h-18 items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 font-bold text-slate-950">
          <span className="grid size-9 place-items-center rounded-xl bg-[#0b1f3a] text-white">
            <BookOpen size={20} />
          </span>
          <span className="text-lg">
            Campus<span className="text-blue-600">Shelf</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Marketplace
          </NavLink>
          {user && (
            <NavLink
              to="/orders"
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              Orders
            </NavLink>
          )}
          {user?.role === "seller" && (
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              Dashboard
            </NavLink>
          )}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {!user ? (
            <>
              <Link to="/login" className="btn btn-ghost">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary">
                Create account
              </Link>
            </>
          ) : (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setProfile((prev) => !prev)}
                aria-expanded={profile}
                className="flex items-center gap-2 rounded-xl border border-slate-200 px-2.5 py-2 text-left hover:bg-slate-50"
              >
                <span className="grid size-8 place-items-center rounded-lg bg-blue-100 text-sm font-bold text-blue-700">
                  {(user.name || "U").charAt(0).toUpperCase()}
                </span>
                <span>
                  <span className="block text-sm font-semibold">{user.name}</span>
                  <span className="block text-[11px] capitalize text-slate-500">
                    {user.role} account
                  </span>
                </span>
                <ChevronDown size={15} />
              </button>
              {profile && (
                <div className="dropdown">
                  {user.role === "seller" && (
                    <Link to="/books/new" onClick={() => setProfile(false)}>
                      <Plus size={16} /> Add a listing
                    </Link>
                  )}
                  <Link to="/orders" onClick={() => setProfile(false)}>
                    <Package size={16} /> My orders
                  </Link>
                  <button onClick={logout} className="text-red-600">
                    <LogOut size={16} /> Log out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        <button
          className="md:hidden"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="border-t border-slate-100 bg-white px-5 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <Link onClick={() => setOpen(false)} to="/" className="mobile-link">
              <BookOpen size={18} /> Marketplace
            </Link>
            {user && (
              <Link onClick={() => setOpen(false)} to="/orders" className="mobile-link">
                <Package size={18} /> Orders
              </Link>
            )}
            {user?.role === "seller" && (
              <>
                <Link onClick={() => setOpen(false)} to="/dashboard" className="mobile-link">
                  <LayoutDashboard size={18} /> Dashboard
                </Link>
                <Link onClick={() => setOpen(false)} to="/books/new" className="mobile-link">
                  <Plus size={18} /> Add a listing
                </Link>
              </>
            )}
            {!user ? (
              <div className="mt-2 flex gap-2">
                <Link
                  onClick={() => setOpen(false)}
                  to="/login"
                  className="btn btn-secondary flex-1"
                >
                  Log in
                </Link>
                <Link
                  onClick={() => setOpen(false)}
                  to="/register"
                  className="btn btn-primary flex-1"
                >
                  Register
                </Link>
              </div>
            ) : (
              <>
                <div className="my-2 border-t border-slate-100" />
                <p className="px-2 text-sm font-semibold">{user.name}</p>
                <button onClick={logout} className="btn justify-start text-red-600">
                  <LogOut size={16} /> Log out
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
