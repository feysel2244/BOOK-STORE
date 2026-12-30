import { createBrowserRouter, Outlet, RouterProvider } from "react-router";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { MarketplaceProvider } from "./context/MarketplaceContext";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import BookDetails from "./pages/BookDetails";
import Dashboard from "./pages/Dashboard";
import CreateBook from "./pages/CreateBook";
import EditBook from "./pages/EditBook";
import Orders from "./pages/Orders";

function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="flex-1">
        <Outlet />
      </div>
      <Footer />
    </div>
  );
}
function Providers() {
  return (
    <AuthProvider>
      <MarketplaceProvider>
        <Outlet />
      </MarketplaceProvider>
    </AuthProvider>
  );
}
function NotFound() {
  return (
    <main className="container py-24 text-center">
      <p className="section-kicker">404 error</p>
      <h1 className="mt-2 text-3xl font-bold">This page isn’t on the shelf</h1>
      <a href="/" className="btn btn-primary mt-6">
        Back to marketplace
      </a>
    </main>
  );
}
const router = createBrowserRouter([
  {
    Component: Providers,
    children: [
      {
        Component: Layout,
        children: [
          { index: true, Component: Home },
          { path: "books/:id", Component: BookDetails },
          { path: "login", Component: Login },
          { path: "register", Component: Register },
          {
            path: "orders",
            element: (
              <ProtectedRoute>
                <Orders />
              </ProtectedRoute>
            ),
          },
          {
            path: "dashboard",
            element: (
              <ProtectedRoute sellerOnly>
                <Dashboard />
              </ProtectedRoute>
            ),
          },
          {
            path: "books/new",
            element: (
              <ProtectedRoute sellerOnly>
                <CreateBook />
              </ProtectedRoute>
            ),
          },
          {
            path: "books/:id/edit",
            element: (
              <ProtectedRoute sellerOnly>
                <EditBook />
              </ProtectedRoute>
            ),
          },
          { path: "*", Component: NotFound },
        ],
      },
    ],
  },
]);
export default function App() {
  return <RouterProvider router={router} />;
}
