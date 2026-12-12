import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AboutPage } from "./AboutPage";

describe("AboutPage", () => {
  it("explains how Encore helps people discover and book events", () => {
    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", { name: "About Encore", level: 1 }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Discover", level: 2 }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Book with confidence", level: 2 }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "How Encore works", level: 2 }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "For attendees", level: 3 }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "For event admins", level: 3 }),
    ).toBeVisible();
    expect(screen.getByText(/concerts, conferences, sports, and theatre/i))
      .toBeVisible();
  });
});
