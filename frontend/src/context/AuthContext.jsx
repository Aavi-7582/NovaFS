// src/context/AuthContext.jsx
import { createContext, useState, useEffect } from "react";
import { api } from "../services/authService";

// 1. Keep this explicit named export
export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const storedUser = localStorage.getItem("user");
      const storedRefreshToken = localStorage.getItem("refreshToken");

      if (storedUser && storedRefreshToken) {
        try {
          setUser(JSON.parse(storedUser));
          await refreshSession(storedRefreshToken);
        } catch (error) {
          console.error("Auth initialization failed:", error);
          logout(); 
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await api.post("/login", { email, password });
      const { user, accessToken, refreshToken } = response.data;

      setUser(user);
      setAccessToken(accessToken);

      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("refreshToken", refreshToken);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || "Login failed. Check your network.",
      };
    }
  };

  const refreshSession = async (tokenToUse) => {
    try {
      const currentRefreshToken = tokenToUse || localStorage.getItem("refreshToken");
      if (!currentRefreshToken) throw new Error("No active refresh token found");

      const response = await api.post("/refresh", { refreshToken: currentRefreshToken });
      const { accessToken: newAccessToken } = response.data;

      setAccessToken(newAccessToken);
      return newAccessToken;
    } catch (error) {
      console.error("Token refresh expired/failed:", error);
      logout(); 
    }
  };

  const logout = async () => {
    try {
      const storedRefreshToken = localStorage.getItem("refreshToken");
      if (storedRefreshToken) {
        await api.post("/logout", { refreshToken: storedRefreshToken });
      }
    } catch (error) {
      console.error("Database logout error:", error);
    } finally {
      setUser(null);
      setAccessToken(null);
      localStorage.removeItem("user");
      localStorage.removeItem("refreshToken");
    }
  };

  return (
    <AuthContext.Provider value={{ user, accessToken, loading, login, logout, refreshSession }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

// 2. Add an explicit default fallback export to satisfy Vite's module graph tree
export default AuthContext;