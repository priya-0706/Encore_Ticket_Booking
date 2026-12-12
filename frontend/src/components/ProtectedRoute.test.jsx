import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { ProtectedRoute } from "./ProtectedRoute";
import { AuthProvider } from "../context/AuthContext";
describe("ProtectedRoute", () => {
  it("redirects an authenticated non-admin away from admin routes", async () => {
    localStorage.setItem(
      "ticket-user",
      JSON.stringify({
        id: "user-1",
        name: "Noor",
        email: "noor@example.com",
        role: "user",
        created_at: "2026-01-01T00:00:00Z",
      }),
    );
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <AuthProvider>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/events" element={<h1>Events dashboard</h1>} />
            </Route>
            <Route element={<ProtectedRoute adminOnly />}>
              <Route path="/admin" element={<h1>Admin tools</h1>} />
            </Route>
            <Route path="/login" element={<h1>Sign in</h1>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Events dashboard" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Admin tools" }),
    ).not.toBeInTheDocument();
    localStorage.clear();
  });
});
