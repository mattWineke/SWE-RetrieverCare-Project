import { createContext, useContext } from "react";

export type Role = "admin" | "staff" | "leader";
export type User = { email: string; role: Role };

export type AuthResult = {
  success: boolean;
  errorMsg?: string;
};

export type AuthState = {
  user: User | null;
  // Change Promise<boolean> for asych network  calls
  login: (email: string, password: string) => Promise<AuthResult>;
  logout: () => void;
};

export const Context = createContext<AuthState | undefined>(undefined);

export const useAuth = (): AuthState => {
  const value = useContext(Context);
  if (!value) throw new Error("AuthProvider is required");
  return value;
};
