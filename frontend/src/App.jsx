import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { SiteFooter } from "./components/SiteFooter";
import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./hooks/useAuth";
import { AboutPage } from "./pages/AboutPage";
import { AdminPage } from "./pages/AdminPage";
import { AdminBookingsPage } from "./pages/AdminBookingsPage";
import { AuthPage } from "./pages/AuthPage";
import { BookingsPage } from "./pages/BookingsPage";
import { ContactPage } from "./pages/ContactPage";
import { EventsPage } from "./pages/EventsPage";
import "./App.css";
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false },
  },
});
function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? "/events" : "/login"} replace />;
}
function NotFound() {
  return (
    <div className="app-shell flex min-h-screen flex-col">
      <main className="empty-state not-found flex-1">
        <span className="empty-state__mark">?</span>
        <h1>That’s not on the lineup.</h1>
        <p>The page you’re looking for has moved or never existed.</p>
        <a className="button button--primary" href="/events">
          Back to events
        </a>
      </main>
      <SiteFooter />
    </div>
  );
}
function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/events" element={<EventsPage />} />
                <Route path="/bookings" element={<BookingsPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
              </Route>
              <Route element={<ProtectedRoute adminOnly />}>
                <Route element={<AppLayout />}>
                  <Route
                    path="/admin"
                    element={<Navigate to="/admin/events" replace />}
                  />
                  <Route path="/admin/events" element={<AdminPage />} />
                  <Route path="/admin/bookings" element={<AdminBookingsPage />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
export default App;
