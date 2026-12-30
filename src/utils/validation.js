export const formatPrice = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return "$0.00";
  return `$${num.toFixed(2).replace(/\.00$/, "")}`;
};

export const isValidImageUrl = (value) => {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return /^\/[A-Za-z0-9/_\-.]+$/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
};

export const validateAuth = (values, isRegister = false) => {
  const errors = {};
  if (isRegister && values.name.trim().length < 2) errors.name = "Enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()))
    errors.email = "Enter a valid university email.";
  if (values.password.length < 6) errors.password = "Password must be at least 6 characters.";
  if (isRegister && values.password !== values.confirmPassword)
    errors.confirmPassword = "Passwords do not match.";
  return errors;
};

export const validateBook = (values, { edit = false } = {}) => {
  const errors = {};
  if (values.title.trim().length < 2) errors.title = "Enter a book title.";
  if (values.author.trim().length < 2) errors.author = "Enter the author name.";
  if (!values.price || Number(values.price) <= 0) errors.price = "Price must be greater than zero.";
  const stockNum = Number(values.stock);
  const minStock = edit ? 0 : 1;
  if (values.stock === "" || !Number.isInteger(stockNum) || stockNum < minStock) {
    errors.stock = edit ? "Enter a whole number (0 or more)." : "Add at least one copy.";
  }
  if (values.description.trim().length < 20) errors.description = "Add at least 20 characters.";
  if (!isValidImageUrl(values.image)) {
    errors.image = "Enter a valid http(s) image URL or /covers/ path.";
  }
  return errors;
};
