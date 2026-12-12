import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";
describe("App", () => {
  it("routes unauthenticated visitors to the sign-in page", () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { name: "Sign in to Encore" }),
    ).toBeVisible();
  });
});
