import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EventCard } from "./EventCard";
const future = new Date(Date.now() + 86_400_000).toISOString();
const now = Date.now();
function makeEvent(overrides = {}) {
  return {
    id: "event-1",
    event_code: "NOOR-001",
    name: "Midnight Jazz",
    venue: "Blue Hall",
    category: "concert",
    starts_at: future,
    ticket_price: "35.00",
    seats_available: 5,
    created_at: future,
    updated_at: future,
    ...overrides,
  };
}
describe("EventCard", () => {
  it("disables booking for sold-out and already-started events", () => {
    const onBook = vi.fn();
    render(
      <>
        <EventCard
          event={makeEvent({ id: "sold-out", seats_available: 0 })}
          now={now}
          onBook={onBook}
        />
        <EventCard
          event={makeEvent({
            id: "started",
            starts_at: new Date(now - 1000).toISOString(),
          })}
          now={now}
          onBook={onBook}
        />
      </>,
    );
    expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Started" })).toBeDisabled();
    expect(onBook).not.toHaveBeenCalled();
  });
  it("limits ticket quantity to seats left and displays the live total", () => {
    render(
      <EventCard
        event={makeEvent({ seats_available: 2 })}
        now={now}
        onBook={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /book tickets/i }));
    const dialog = screen.getByRole("dialog", { name: /book midnight jazz/i });
    const increment = within(dialog).getByRole("button", {
      name: "Increase tickets",
    });
    fireEvent.click(increment);
    expect(within(dialog).getByText("$70.00")).toBeVisible();
    expect(increment).toBeDisabled();
  });

  it("renders the booking dialog outside the event card", () => {
    const { container } = render(
      <EventCard event={makeEvent()} now={now} onBook={vi.fn()} />,
    );

    fireEvent.click(
      within(container).getByRole("button", { name: /book tickets/i }),
    );

    expect(within(container).getByRole("dialog").closest(".event-card")).toBeNull();
  });
});
