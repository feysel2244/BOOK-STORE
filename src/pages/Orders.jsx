import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Check, ChevronRight, Clock3, Package, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useMarketplace } from "../context/MarketplaceContext";
import { getMyOrders, updateOrderStatus } from "../services/ordersApi";
import { formatPrice } from "../utils/validation";

const colors = { Pending: "amber", Accepted: "blue", Completed: "emerald", Cancelled: "slate" };

export default function Orders() {
  const { user } = useAuth();
  const { refreshBooks } = useMarketplace();
  const isSeller = user.role === "seller";

  const [scope, setScope] = useState(isSeller ? "sales" : "purchases");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);

  const loadOrders = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const list = await getMyOrders({ scope: scope === "purchases" ? "purchases" : undefined });
      setOrders(list);
    } catch (err) {
      setError(err.message || "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const changeStatus = async (order, nextStatus) => {
    setError("");
    setUpdating(true);
    try {
      const updated = await updateOrderStatus(order.id, nextStatus);
      setOrders((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setSelected(updated);
      if (nextStatus === "Cancelled") {
        refreshBooks().catch(() => {});
      }
    } catch (err) {
      setError(err.message || "Could not update order status.");
    } finally {
      setUpdating(false);
    }
  };

  const statusMessage = (status) => {
    switch (status) {
      case "Pending":
        return scope === "sales"
          ? "Review and accept this order so the buyer can coordinate campus pickup."
          : "Waiting for the seller to accept your order.";
      case "Accepted":
        return "Order confirmed. Meet on campus to exchange the book and mark it completed.";
      case "Completed":
        return "This campus exchange is complete. Thanks for using CampusShelf!";
      case "Cancelled":
        return "This order was cancelled and any reserved stock was returned.";
      default:
        return "Your order is moving through the campus exchange process.";
    }
  };

  const canSellerAct = selected && scope === "sales" && String(selected.sellerId) === String(user.id);
  const canBuyerCancel =
    selected &&
    String(selected.buyerId) === String(user.id) &&
    selected.status === "Pending" &&
    scope === "purchases";

  return (
    <main className="container py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="section-kicker">
            {scope === "sales" ? "Incoming sales" : "Your purchases"}
          </p>
          <h1 className="text-3xl font-bold text-slate-950">Orders</h1>
          <p className="mt-2 text-slate-500">Track current orders and review your order history.</p>
        </div>
        {isSeller && (
          <div className="inline-flex w-fit rounded-xl border border-slate-200 bg-white p-1">
            <button
              onClick={() => setScope("sales")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                scope === "sales" ? "bg-[#0b1f3a] text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              Incoming sales
            </button>
            <button
              onClick={() => setScope("purchases")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                scope === "purchases"
                  ? "bg-[#0b1f3a] text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              My purchases
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="flex-none" />
          <span>{error}</span>
        </div>
      )}

      <div className="panel overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-500">Loading orders…</div>
        ) : orders.length ? (
          <div className="divide-y divide-slate-100">
            {orders.map((order) => (
              <button key={order.id} onClick={() => setSelected(order)} className="order-row">
                <img src={order.image} alt="" />
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate font-semibold text-slate-900">{order.title}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {order.orderCode || order.id} ·{" "}
                    {new Date(order.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                    {scope === "sales" && order.buyerName ? ` · Buyer: ${order.buyerName}` : ""}
                    {scope === "purchases" && order.sellerName
                      ? ` · Seller: ${order.sellerName}`
                      : ""}
                  </p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="font-bold">{formatPrice(order.total)}</p>
                  <p className="text-xs text-slate-500">Qty {order.quantity}</p>
                </div>
                <span className={`status ${colors[order.status] || "slate"}`}>{order.status}</span>
                <ChevronRight size={18} className="text-slate-400" />
              </button>
            ))}
          </div>
        ) : (
          <div className="py-16 text-center">
            <Package className="mx-auto text-slate-300" size={42} />
            <h2 className="mt-4 font-semibold">No orders yet</h2>
            <p className="mt-1 text-sm text-slate-500">
              {scope === "sales"
                ? "Orders from campus buyers will appear here."
                : "Your textbook purchases will appear here."}
            </p>
          </div>
        )}
      </div>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="absolute right-5 top-5 text-slate-400 hover:text-slate-700"
              onClick={() => setSelected(null)}
              aria-label="Close modal"
            >
              <X />
            </button>
            <p className="section-kicker">Order details</p>
            <h2 className="mt-1 text-xl font-bold">{selected.orderCode || selected.id}</h2>
            <div className="my-6 flex gap-4 rounded-xl bg-slate-50 p-4">
              <img src={selected.image} className="h-24 w-16 rounded object-cover" alt="" />
              <div>
                <p className="font-semibold">{selected.title}</p>
                <p className="mt-1 text-sm text-slate-500">
                  Quantity: {selected.quantity}
                  {selected.unitPrice ? ` · ${formatPrice(selected.unitPrice)} each` : ""}
                </p>
                {(selected.buyerName || selected.sellerName) && (
                  <p className="mt-1 text-xs text-slate-500">
                    {scope === "sales"
                      ? `Buyer: ${selected.buyerName || "Student"}`
                      : `Seller: ${selected.sellerName || "Campus Seller"}`}
                  </p>
                )}
                <p className="mt-3 text-lg font-bold">{formatPrice(selected.total)}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="grid size-9 flex-none place-items-center rounded-full bg-blue-100 text-blue-700">
                <Clock3 size={18} />
              </span>
              <div>
                <p className="font-semibold">Status: {selected.status}</p>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  {statusMessage(selected.status)}
                </p>
              </div>
            </div>

            {canSellerAct && selected.status === "Pending" && (
              <div className="mt-6 flex gap-2">
                <button
                  disabled={updating}
                  onClick={() => changeStatus(selected, "Accepted")}
                  className="btn btn-primary flex-1"
                >
                  <Check size={16} /> Accept order
                </button>
                <button
                  disabled={updating}
                  onClick={() => changeStatus(selected, "Cancelled")}
                  className="btn btn-secondary flex-1 text-red-600"
                >
                  Cancel
                </button>
              </div>
            )}

            {canSellerAct && selected.status === "Accepted" && (
              <div className="mt-6 flex gap-2">
                <button
                  disabled={updating}
                  onClick={() => changeStatus(selected, "Completed")}
                  className="btn btn-primary flex-1"
                >
                  <Check size={16} /> Mark completed
                </button>
                <button
                  disabled={updating}
                  onClick={() => changeStatus(selected, "Cancelled")}
                  className="btn btn-secondary flex-1 text-red-600"
                >
                  Cancel
                </button>
              </div>
            )}

            {canBuyerCancel && (
              <button
                disabled={updating}
                onClick={() => changeStatus(selected, "Cancelled")}
                className="btn btn-secondary mt-6 w-full text-red-600"
              >
                {updating ? "Cancelling…" : "Cancel order"}
              </button>
            )}

            <button onClick={() => setSelected(null)} className="btn btn-ghost mt-3 w-full">
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
