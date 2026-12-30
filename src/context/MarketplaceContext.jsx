import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as booksApi from "../services/booksApi";
import * as ordersApi from "../services/ordersApi";

const MarketplaceContext = createContext(null);

export function MarketplaceProvider({ children }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshBooks = useCallback(async () => {
    setError("");
    try {
      const list = await booksApi.getBooks();
      setBooks(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || "Could not load books.");
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBooks().catch((err) => console.error("Could not load books:", err));
  }, [refreshBooks]);

  const addBook = useCallback(
    async (data) => {
      const book = await booksApi.createBook(data);
      await refreshBooks();
      return book;
    },
    [refreshBooks],
  );

  const editBook = useCallback(
    async (id, data) => {
      const book = await booksApi.updateBook(id, data);
      await refreshBooks();
      return book;
    },
    [refreshBooks],
  );

  const removeBook = useCallback(
    async (id) => {
      await booksApi.deleteBook(id);
      await refreshBooks();
    },
    [refreshBooks],
  );

  const placeOrder = useCallback(
    async (data) => {
      const order = await ordersApi.createOrder(data);
      await refreshBooks();
      return order;
    },
    [refreshBooks],
  );

  return (
    <MarketplaceContext.Provider
      value={{ books, loading, error, refreshBooks, addBook, editBook, removeBook, placeOrder }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export const useMarketplace = () => useContext(MarketplaceContext);
