import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  function signOut() {
    logout();
    navigate("/login");
  }
  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink className="brand" to="/events" aria-label="Encore home">
          <span className="brand-mark">e</span>
          <span>
            encore<span className="brand-period">.</span>
          </span>
        </NavLink>
        <nav className="topbar-nav" aria-label="Main navigation">
          <NavLink
            to="/events"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Discover
          </NavLink>
          <NavLink
            to="/bookings"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            My bookings
          </NavLink>
          {user?.role === "admin" && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              Manage events
            </NavLink>
          )}
        </nav>
        <div className="topbar-account">
          <span className="avatar" aria-hidden="true">
            {user?.name.slice(0, 1).toUpperCase()}
          </span>
          <span className="account-name">{user?.name}</span>
          {user?.role === "admin" && <span className="role-pill">Admin</span>}
          <button className="sign-out" onClick={signOut}>
            Sign out
          </button>
        </div>
      </header>
      <main className="page-main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <span>
          encore<span className="brand-period">.</span>
        </span>
        <span>Make room for a good night.</span>
        <span>Encore Events</span>
      </footer>
    </div>
  );
}
