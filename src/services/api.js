const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

let csrfToken = null;

export function setCsrfToken(token) {
  csrfToken = token || null;
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const isStateChanging = !["GET", "HEAD", "OPTIONS"].includes(method);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include", // sends the HttpOnly auth cookie
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(isStateChanging && csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof payload === "object" && payload !== null
        ? payload.message || payload.error || "Request failed"
        : payload || "Request failed";
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  if (payload && typeof payload === "object" && payload.csrfToken) {
    setCsrfToken(payload.csrfToken);
  }

  return payload;
}

export const unwrap = (payload, key) =>
  payload?.data?.[key] ?? payload?.[key] ?? payload?.data ?? payload;
