import { createContext, useContext, useEffect, useState } from "react";
import * as api from "../services/authApi";

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  useEffect(() => {
    let active = true;
    api.getCurrentUser()
      .then((current) => { if (active) setUser(current); })
      .catch((error) => console.error("Could not restore session:", error))
      .finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);
  const signIn = async (values) => { const result = await api.login(values); setUser(result); return result; };
  const signUp = async (values) => { const result = await api.register(values); setUser(result); return result; };
  const signOut = async () => { try { await api.logout(); } finally { setUser(null); } };
  return <AuthContext.Provider value={{ user, authLoading, signIn, signUp, signOut }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
