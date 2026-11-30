import React, { useState } from "react";
import { Context, type Role, type User } from "./useAuth";

export const AuthProvider: React.FC<React.PropsWithChildren> = ({children}) => { 
  const [user, setUser] = useState<User | null>(() => { 
    const token = localStorage.getItem("authToken"); 
    const role = localStorage.getItem("userRole"); 
    const email = localStorage.getItem("userEmail") || ""; return token && role ? { email, role: role as Role } : null; });
  
    const login = async (email: string, password: string): Promise<boolean> => {
    try{
      const response = await fetch("http://127.0.0.1:8000/api/login", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({email, password}),
      });

      if (!response.ok){
        return false; // Returns false if backend rejects credentials (401/403)
      }

    const data = await response.json();

    // Store  authentication token & user role in browser session storage
    localStorage.setItem("authToken", data.token);
    localStorage.setItem("userRole", data.user.role);
    localStorage.setItem("userName", data.user.full_name);

    //  Update gloabl react user state
    setUser({
      email: data.user.email,
      role: data.user.role as any,
    });

    return true;
    } catch (err) {
      console.error("Network error connection to backend:", err);
      return false;
    }
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  return (
    <Context.Provider value = {{ user, login, logout}}>
      {children}
    </Context.Provider>
  );

};