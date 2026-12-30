import { apiRequest, unwrap } from "./api";

export async function createOrder({ book, bookId, quantity = 1 }) {
  return unwrap(
    await apiRequest("/orders", {
      method: "POST",
      body: JSON.stringify({ bookId: bookId ?? book?.id, quantity }),
    }),
    "order",
  );
}

export async function getMyOrders({ scope } = {}) {
  const query = scope ? `?scope=${encodeURIComponent(scope)}` : "";
  const result = await apiRequest(`/orders/my-orders${query}`);
  const orders = unwrap(result, "orders");
  return Array.isArray(orders) ? orders : [];
}

export async function updateOrderStatus(id, status) {
  const result = await apiRequest(`/orders/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return unwrap(result, "order");
}

export async function getSellerDashboard() {
  return unwrap(await apiRequest("/seller/dashboard"), "stats");
}
