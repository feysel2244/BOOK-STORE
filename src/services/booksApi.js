import { apiRequest, unwrap } from "./api";

const booksFrom = (result) => unwrap(result, "books") ?? [];
export async function getBooks() { return booksFrom(await apiRequest("/books")); }
export async function getBookById(id) {
  const result = await apiRequest(`/books/${encodeURIComponent(id)}`);
  return unwrap(result, "book");
}
export async function createBook(bookData) {
  const { sellerId, sellerName, id, ...payload } = bookData;
  return unwrap(await apiRequest("/books", { method: "POST", body: JSON.stringify(payload) }), "book");
}
export async function updateBook(id, bookData) {
  const { sellerId, sellerName, id: ignoredId, ...payload } = bookData;
  return unwrap(await apiRequest(`/books/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(payload) }), "book");
}
export async function deleteBook(id) {
  return apiRequest(`/books/${encodeURIComponent(id)}`, { method: "DELETE" });
}
