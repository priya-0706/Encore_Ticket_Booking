import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "./App";
afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState({}, "", "/");
});
describe("App", () => {
  it("routes unauthenticated visitors to the sign-in page", () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { name: "Sign in to Encore" }),
    ).toBeVisible();
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Encore Events");
  });

  it("renders the shared footer on the not-found page", () => {
    window.history.pushState({}, "", "/missing-page");

    render(<App />);

    expect(
      screen.getByRole("heading", { name: "That’s not on the lineup." }),
    ).toBeVisible();
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Encore Events");
  });

  it.each(["user", "admin"])("opens About Us for %s accounts", (role) => {
    localStorage.setItem(
      "ticket-user",
      JSON.stringify({ name: "Presenter", role }),
    );
    window.history.pushState({}, "", "/about");

    render(<App />);

    expect(
      screen.getByRole("heading", { name: "About Encore", level: 1 }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "About us" })).toBeVisible();
  });
});
