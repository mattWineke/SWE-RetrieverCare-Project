import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth, type Role } from "./AuthContext";
const RequireRole: React.FC<React.PropsWithChildren<{ allow: Role[] }>> = ({ allow, children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (!allow.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};
export default RequireRole;
