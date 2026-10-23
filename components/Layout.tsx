import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const signOut = () => { logout(); navigate("/", { replace: true }); };
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">RC</span><div><strong>Retriever CARE</strong><small>Dashboard prototype</small></div></div>
      <nav className="nav-links" aria-label="Main">
        <NavLink to="/dashboard">Dashboard</NavLink>
        {user?.role !== "leader" && <>
          <NavLink to="/stories">Stories</NavLink>
          <NavLink to="/data-entry">Data Entry</NavLink>
          <NavLink to="/messages">Messages</NavLink>
        </>}
      </nav>
      <div className="account"><span>{user?.email}</span><small>{user?.role}</small>
        <button type="button" onClick={signOut}>Sign out</button>
      </div>
    </aside>
    <main className="main-content"><Outlet /></main>
  </div>;
};
export default Layout;
