import { useState } from "react";
import { createPortal } from "react-dom";
const categoryColors = {
  concert: "event-art--concert",
  conference: "event-art--conference",
  sports: "event-art--sports",
  theatre: "event-art--theatre",
};
export function EventCard({
  event,
  now,
  onBook,
  isBooking = false,
  isAdmin = false,
  onEdit,
  onDelete,
  onAddSeats,
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [tickets, setTickets] = useState(1);
  const startsAt = new Date(event.starts_at);
  const hasStarted = startsAt.getTime() <= now;
  const soldOut = event.seats_available === 0;
  const bookingDisabled = soldOut || hasStarted;
  const total = (Number(event.ticket_price) * tickets).toFixed(2);
  function submitBooking() {
    onBook(event.id, tickets);
    setDialogOpen(false);
    setTickets(1);
  }
  return (
    <article className="event-card">
      <div className={`event-art ${categoryColors[event.category]}`}>
        <span className="event-art__category">{event.category}</span>
        <span className="event-art__initial" aria-hidden="true">
          {event.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="event-art__date">
          {startsAt.toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })}
        </span>
      </div>
      <div className="event-card__body">
        <p className="eyebrow">{event.venue}</p>
        <h3>{event.name}</h3>
        <p className="event-card__date">
          {startsAt.toLocaleDateString(undefined, {
            weekday: "short",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
          <span aria-hidden="true"> · </span>
          {startsAt.toLocaleTimeString(undefined, {
            hour: "numeric",
            minute: "2-digit",
          })}
        </p>
        <div className="event-card__footer">
          <div>
            <strong>${Number(event.ticket_price).toFixed(2)}</strong>
            <span className="muted"> / ticket</span>
          </div>
          {isAdmin ? (
            <div className="event-card__admin-actions">
              <button
                className="icon-button"
                onClick={() => onEdit?.(event)}
                aria-label={`Edit ${event.name}`}
              >
                Edit
              </button>
              <button
                className="icon-button"
                onClick={() => onAddSeats?.(event)}
                aria-label={`Add seats to ${event.name}`}
              >
                + Seats
              </button>
              <button
                className="icon-button icon-button--danger"
                onClick={() => onDelete?.(event)}
                aria-label={`Delete ${event.name}`}
              >
                Delete
              </button>
            </div>
          ) : (
            <button
              className={`button ${bookingDisabled ? "button--subtle" : "button--primary"}`}
              disabled={bookingDisabled}
              onClick={() => setDialogOpen(true)}
            >
              {soldOut ? "Sold out" : hasStarted ? "Started" : "Book tickets"}
            </button>
          )}
        </div>
      </div>

      {dialogOpen && (
        createPortal(
          <div
            className="dialog-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setDialogOpen(false);
            }}
          >
            <section
              className="booking-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby={`book-title-${event.id}`}
            >
              <button
                className="dialog-close"
                aria-label="Close booking dialog"
                onClick={() => setDialogOpen(false)}
              >
                ×
              </button>
              <p className="eyebrow">Reserve your spot</p>
              <h2 id={`book-title-${event.id}`}>Book {event.name}</h2>
              <p className="muted">
                {event.venue} · {startsAt.toLocaleDateString()}
              </p>
              <div className="quantity-row">
                <div>
                  <strong>Tickets</strong>
                  <span className="muted">
                    {" "}
                    · ${Number(event.ticket_price).toFixed(2)} each
                  </span>
                </div>
                <div className="quantity-stepper" aria-label="Ticket quantity">
                  <button
                    aria-label="Decrease tickets"
                    disabled={tickets <= 1}
                    onClick={() =>
                      setTickets((count) => Math.max(1, count - 1))
                    }
                  >
                    −
                  </button>
                  <output aria-live="polite">{tickets}</output>
                  <button
                    aria-label="Increase tickets"
                    disabled={tickets >= event.seats_available}
                    onClick={() =>
                      setTickets((count) =>
                        Math.min(event.seats_available, count + 1),
                      )
                    }
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="booking-total">
                <span>Total</span>
                <strong>${total}</strong>
              </div>
              <button
                className="button button--primary button--wide"
                disabled={isBooking}
                onClick={submitBooking}
              >
                {isBooking ? "Booking…" : "Confirm booking"}
              </button>
              <p className="fine-print">
                You can cancel before the event starts.
              </p>
            </section>
          </div>,
          document.body,
        )
      )}
    </article>
  );
}
