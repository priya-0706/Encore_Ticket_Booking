import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { AppLayout } from "./AppLayout";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function renderAboutPanel(role) {
  localStorage.setItem(
    "ticket-user",
    JSON.stringify({ name: "Presenter", role }),
  );

  return render(
    <MemoryRouter initialEntries={["/about"]}>
      <AuthProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/about" element={<h1>About Encore</h1>} />
            <Route path="/contact" element={<h1>Contact us</h1>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("AppLayout", () => {
  it.each([
    ["user", false],
    ["admin", true],
  ])("shows About Us in the %s panel", (role, isAdmin) => {
    renderAboutPanel(role);

    expect(screen.getByRole("link", { name: "About us" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Contact us" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "About Encore" })).toBeVisible();
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Encore Events");
    if (isAdmin) {
      expect(screen.getByRole("link", { name: "Manage events" })).toBeVisible();
    } else {
      expect(
        screen.queryByRole("link", { name: "Manage events" }),
      ).not.toBeInTheDocument();
    }
  });
});
