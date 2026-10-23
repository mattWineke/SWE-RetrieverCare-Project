import React, { createContext, useContext, useState } from "react";
export type Role = "admin" | "staff" | "leader";
type User = { email: string; role: Role };
type AuthState = { user: User | null; login: (email: string, password: string) => boolean; logout: () => void };
const DEMO: Record<string, { password: string; role: Role }> = {
  "admin@umbc.edu": { password: "admin123", role: "admin" },
  "staff@umbc.edu": { password: "staff123", role: "staff" },
  "leader@umbc.edu": { password: "leader123", role: "leader" }
};
const Context = createContext<AuthState | undefined>(undefined);
export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const login = (email: string, password: string) => {
    const address = email.trim().toLowerCase();
    const match = DEMO[address];
    if (!match || match.password !== password) return false;
    setUser({ email: address, role: match.role });
    return true;
  };
  return <Context.Provider value={{ user, login, logout: () => setUser(null) }}>{children}</Context.Provider>;
};
export const useAuth = (): AuthState => {
  const value = useContext(Context);
  if (!value) throw new Error("AuthProvider is required");
  return value;
};
