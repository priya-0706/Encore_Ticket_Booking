import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { server } from "../test/server";
import { BookingsPage } from "./BookingsPage";
afterEach(() => {
  localStorage.clear();
});
describe("BookingsPage", () => {
  it("only offers cancellation for confirmed bookings whose event has not started", async () => {
    const now = Date.now();
    const bookings = [
      {
        id: "future",
        status: "confirmed",
        starts_at: new Date(now + 86_400_000).toISOString(),
      },
      {
        id: "started",
        status: "confirmed",
        starts_at: new Date(now - 86_400_000).toISOString(),
      },
      {
        id: "cancelled",
        status: "cancelled",
        starts_at: new Date(now + 86_400_000).toISOString(),
      },
    ].map(({ id, status, starts_at }) => ({
      id,
      user_id: "user-1",
      event_id: `event-${id}`,
      tickets: 1,
      unit_price: "35.00",
      total_price: "35.00",
      booked_at: new Date(now).toISOString(),
      status,
      cancelled_at: status === "cancelled" ? new Date(now).toISOString() : null,
      event: {
        id: `event-${id}`,
        event_code: id.toUpperCase(),
        name: `Event ${id}`,
        venue: "Main Hall",
        category: "concert",
        starts_at,
      },
    }));
    server.use(
      http.get("http://localhost:8000/api/bookings/me", () =>
        HttpResponse.json({ items: bookings }),
      ),
    );
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <BookingsPage />
      </QueryClientProvider>,
    );
    expect(await screen.findAllByRole("article")).toHaveLength(3);
    expect(
      screen.getAllByRole("button", { name: "Cancel booking" }),
    ).toHaveLength(1);
  });
});
