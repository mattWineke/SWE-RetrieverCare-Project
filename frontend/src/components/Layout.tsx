import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import PawMark from './PawMark';

const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const signOut = () => {
    logout();
    navigate('/', { replace: true });
  };

  const roleName =
    user?.role === 'admin'
      ? 'Admin viewer'
      : user?.role === 'leader'
      ? 'Leader viewer'
      : 'Staff viewer';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <PawMark />
          </span>
          <div className="brand-text">
            <strong>
              RETRIEVER
              <br />
              CARE
            </strong>
            <small>IMPACT CENTER</small>
          </div>
        </div>

        <div className="sidebar-division" />
        <div className="nav-caption">WORKSPACE</div>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/dashboard">
            <span className="nav-icon" aria-hidden="true">▦</span> Dashboard
          </NavLink>
          <NavLink to="/forecast">
            <span className="nav-icon" aria-hidden="true">↗</span> Demand Forecast
          </NavLink>

          {user?.role !== 'leader' && (
            <>
              <NavLink to="/stories">
                <span className="nav-icon" aria-hidden="true">▤</span> Student Stories
              </NavLink>
              <NavLink to="/data-entry">
                <span className="nav-icon" aria-hidden="true">✎</span> Data Entry
              </NavLink>
            </>
          )}

          {user?.role === 'admin' && (
            <NavLink to="/admin">
              <span className="nav-icon" aria-hidden="true">⚙</span> Admin Portal
            </NavLink>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="account">
            <span className="account-avatar" aria-hidden="true">
              {user?.role?.slice(0, 1).toUpperCase()}
            </span>
            <div className="account-info">
              <strong>{roleName}</strong>
              <span title={user?.email}>{user?.email}</span>
            </div>
          </div>
          <button type="button" className="sign-out-button" onClick={signOut}>
            Sign out <span aria-hidden="true">↗</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;