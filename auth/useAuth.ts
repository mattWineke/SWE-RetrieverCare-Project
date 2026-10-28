import { createContext, useContext } from "react";

export type Role = "admin" | "staff" | "leader";
export type User = { email: string; role: Role };
export type AuthState = {
  user: User | null;
  login: (email: string, password: string) => boolean;
  logout: () => void;
};

export const Context = createContext<AuthState | undefined>(undefined);

export const useAuth = (): AuthState => {
  const value = useContext(Context);
  if (!value) throw new Error("AuthProvider is required");
  return value;
};
