import { apiRequest, setCsrfToken, unwrap } from "./api";

export async function login(credentials) {
  const result = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
  return unwrap(result, "user");
}

export async function register(userData) {
  const { confirmPassword, ...payload } = userData;
  const result = await apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return unwrap(result, "user");
}

export async function getCurrentUser() {
  try {
    const result = await apiRequest("/auth/me");
    return unwrap(result, "user");
  } catch (error) {
    if (error.status === 401 || /401|unauthori[sz]ed|unauthenticated/i.test(error.message)) {
      setCsrfToken(null);
      return null;
    }
    throw error;
  }
}

export async function logout() {
  try {
    return await apiRequest("/auth/logout", { method: "POST" });
  } finally {
    setCsrfToken(null);
  }
}
