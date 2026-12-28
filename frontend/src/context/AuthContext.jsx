import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { apiRequest } from "../api/client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currUser, setCurrUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest("/api/auth/me");
      setCurrUser(data.user || null);
    } catch {
      setCurrUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (username, password) => {
    const data = await apiRequest("/api/auth/login", {
      method: "POST",
      body: { username, password },
    });
    setCurrUser(data.user);
    return data;
  };

  const signup = async (username, email, password) => {
    const data = await apiRequest("/api/auth/signup", {
      method: "POST",
      body: { username, email, password },
    });
    setCurrUser(data.user);
    return data;
  };

  const logout = async () => {
    const data = await apiRequest("/api/auth/logout", {
      method: "POST",
    });
    setCurrUser(null);
    return data;
  };

  return (
    <AuthContext.Provider value={{ currUser, loading, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
