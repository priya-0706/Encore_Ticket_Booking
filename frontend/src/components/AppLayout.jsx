import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { SiteFooter } from "./SiteFooter";
export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  function signOut() {
    logout();
    navigate("/login");
  }
  return (
    <div className="app-shell flex min-h-screen flex-col">
      <header className="topbar sticky top-0 z-20 flex h-[70px] items-center justify-between">
        <NavLink className="brand" to="/events" aria-label="Encore home">
          <span className="brand-mark">e</span>
          <span>
            encore<span className="brand-period">.</span>
          </span>
        </NavLink>
        <nav className="topbar-nav flex h-full items-center gap-8" aria-label="Main navigation">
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
          <NavLink
            to="/about"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            About us
          </NavLink>
          <NavLink
            to="/contact"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            Contact us
          </NavLink>
          {user?.role === "admin" && (
            <>
              <NavLink
                to="/admin/events"
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                Admin events
              </NavLink>
              <NavLink
                to="/admin/bookings"
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                Bookings
              </NavLink>
            </>
          )}
        </nav>
        <div className="topbar-account flex items-center gap-2.5">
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
      <main className="page-main w-full flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
