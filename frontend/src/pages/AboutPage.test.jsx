import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AboutPage } from "./AboutPage";

describe("AboutPage", () => {
  it("explains how Encore helps people discover and book events", () => {
    render(<AboutPage />);

    expect(
      screen.getByRole("heading", { name: "About Encore", level: 1 }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Discover", level: 2 }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Book with confidence", level: 2 }),
    ).toBeVisible();
    expect(screen.getByText(/concerts, conferences, sports, and theatre/i))
      .toBeVisible();
  });
});
