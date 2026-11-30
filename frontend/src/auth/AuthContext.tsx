import React, { useState } from "react";
import { Context, type User, type AuthResult } from "./useAuth";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const AUTH_KEYS = {
  TOKEN: "authToken",
  ROLE: "userRole",
  EMAIL: "userEmail",
  NAME: "userName",
} as const;

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const savedRole = localStorage.getItem(AUTH_KEYS.ROLE);
    const savedToken = localStorage.getItem(AUTH_KEYS.TOKEN);
    const savedEmail = localStorage.getItem(AUTH_KEYS.EMAIL);

    if (savedRole && savedToken && savedEmail) {
      return {
        email: savedEmail,
        role: savedRole as User["role"],
      };
    }
    return null;
  });

  const login = async (email: string, password: string): Promise<AuthResult> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          return { success: false, errorMsg: "Invalid email or password." };
        }
        if (response.status === 403) {
          return { success: false, errorMsg: "Account is disabled. Contact system admin." };
        }
        return { success: false, errorMsg: `Server error (${response.status}). Please try again.` };
      }

      const data = await response.json();

      localStorage.setItem(AUTH_KEYS.TOKEN, data.token);
      localStorage.setItem(AUTH_KEYS.ROLE, data.user.role);
      localStorage.setItem(AUTH_KEYS.EMAIL, data.user.email);
      localStorage.setItem(AUTH_KEYS.NAME, data.user.full_name);

      setUser({
        email: data.user.email,
        role: data.user.role as User["role"],
      });

      return { success: true };
    } catch (err) {
      console.error("Network error connecting to backend:", err);
      return {
        success: false,
        errorMsg: `🔌 Cannot connect to backend server. Please check if FastAPI/Uvicorn is running on ${API_BASE_URL}.`,
      };
    }
  };

  const logout = () => {
    Object.values(AUTH_KEYS).forEach((key) => localStorage.removeItem(key));
    setUser(null);
  };

  return (
    <Context.Provider value={{ user, login, logout }}>
      {children}
    </Context.Provider>
  );
};