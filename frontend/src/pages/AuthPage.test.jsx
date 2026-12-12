import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { AuthProvider } from "../context/AuthContext";
import { server } from "../test/server";
import { AuthPage } from "./AuthPage";
afterEach(() => {
  localStorage.clear();
});
describe("AuthPage", () => {
  it("signs in, persists the session, and navigates to the event dashboard", async () => {
    const user = {
      id: "user-1",
      name: "Noor",
      email: "noor@example.com",
      role: "user",
      created_at: "2026-01-01T00:00:00Z",
    };
    server.use(
      http.post("http://localhost:8000/api/auth/login", () =>
        HttpResponse.json({
          access_token: "signed-token",
          token_type: "bearer",
          user,
        }),
      ),
    );
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/events" element={<h1>Discover events</h1>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "strong-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByRole("heading", { name: "Discover events" });
    await waitFor(() =>
      expect(localStorage.getItem("ticket-access-token")).toBe("signed-token"),
    );
    expect(
      JSON.parse(localStorage.getItem("ticket-user") ?? "{}"),
    ).toMatchObject({ id: user.id });
  });
});
