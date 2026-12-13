import { NavLink } from "react-router-dom";

export function AdminNavigation() {
  return (
    <nav className="admin-navigation" aria-label="Admin pages">
      <NavLink to="/admin/events">Manage events</NavLink>
      <NavLink to="/admin/bookings">Confirm bookings</NavLink>
    </nav>
  );
}
