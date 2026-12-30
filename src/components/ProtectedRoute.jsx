import { Navigate, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
export default function ProtectedRoute({ children, sellerOnly = false }) {
  const { user, authLoading } = useAuth();
  const location = useLocation();
  if (authLoading) return <div className="container py-20 text-center text-slate-500">Loading your session…</div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (sellerOnly && user.role !== "seller") return <Navigate to="/" replace />;
  return children;
}
