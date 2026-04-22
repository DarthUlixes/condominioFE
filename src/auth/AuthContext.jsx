import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import api from "../api/client";
import { disconnectEcho, getEcho } from "../echo/boot";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  /** Se incrementa cada vez que Echo se conecta o desconecta; el chat/encuestas se re-suscriben. */
  const [echoRevision, setEchoRevision] = useState(0);
  const bumpEcho = useCallback(() => setEchoRevision((n) => n + 1), []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setUser(null);
      disconnectEcho();
      bumpEcho();
      return null;
    }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
      getEcho(token);
      bumpEcho();
      return data;
    } catch {
      localStorage.removeItem("token");
      setUser(null);
      disconnectEcho();
      bumpEcho();
      return null;
    }
  }, [bumpEcho]);

  useEffect(() => {
    (async () => {
      await refreshUser();
      setLoading(false);
    })();
  }, [refreshUser]);

  const login = useCallback(async (email, password, deviceName) => {
    const { data } = await api.post("/auth/login", {
      email,
      password,
      device_name: deviceName ?? (typeof navigator !== "undefined" ? navigator.userAgent : "web"),
    });
    localStorage.setItem("token", data.token);
    setUser(data.user);
    getEcho(data.token);
    bumpEcho();
    return data.user;
  }, [bumpEcho]);

  const register = useCallback(async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* ignore */
    }
    localStorage.removeItem("token");
    setUser(null);
    disconnectEcho();
    bumpEcho();
  }, [bumpEcho]);

  const clearSession = useCallback(() => {
    localStorage.removeItem("token");
    setUser(null);
    disconnectEcho();
    bumpEcho();
  }, [bumpEcho]);

  const value = useMemo(
    () => ({
      user,
      loading,
      echoRevision,
      login,
      register,
      logout,
      clearSession,
      refreshUser,
      setUser,
    }),
    [user, loading, echoRevision, login, register, logout, clearSession, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }
  return ctx;
}
