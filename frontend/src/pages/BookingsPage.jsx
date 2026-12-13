import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { cancelBooking, getMyBookings } from "../api/events";
import { ApiError } from "../api/client";
import { useCurrentTime } from "../hooks/useCurrentTime";
export function BookingsPage() {
  const queryClient = useQueryClient();
  const now = useCurrentTime();
  const [notice, setNotice] = useState("");
  const bookingsQuery = useQuery({
    queryKey: ["bookings"],
    queryFn: getMyBookings,
  });
  const cancelMutation = useMutation({
    mutationFn: cancelBooking,
    onSuccess: () => {
      setNotice("Booking cancelled. Your seats are back in the pool.");
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["events"] });
    },
    onError: (error) =>
      setNotice(
        error instanceof ApiError
          ? error.message
          : "Could not cancel this booking.",
      ),
  });
  return (
    <section className="content-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">YOUR PLANS</p>
          <h1>
            My <em>bookings.</em>
          </h1>
        </div>
        <p className="section-aside">
          Every good night starts
          <br />
          with showing up.
        </p>
      </div>
      {notice && (
        <div className="alert alert--notice" role="status">
          {notice}
          <button onClick={() => setNotice("")} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}
      {bookingsQuery.isLoading ? (
        <div className="booking-list" aria-label="Loading bookings">
          {[1, 2].map((item) => (
            <div className="booking-skeleton" key={item} />
          ))}
        </div>
      ) : bookingsQuery.isError ? (
        <div className="alert alert--error" role="alert">
          {bookingsQuery.error.message}
        </div>
      ) : bookingsQuery.data?.items.length ? (
        <div className="booking-list">
          {bookingsQuery.data.items.map((booking) => {
            const startsAt = new Date(booking.event.starts_at);
            const canCancel =
              ["pending", "confirmed"].includes(booking.status) &&
              startsAt.getTime() > now;
            return (
              <article className="booking-card" key={booking.id}>
                <div
                  className={`booking-date booking-date--${booking.event.category}`}
                >
                  <span>
                    {startsAt.toLocaleDateString(undefined, { month: "short" })}
                  </span>
                  <strong>
                    {startsAt.toLocaleDateString(undefined, { day: "2-digit" })}
                  </strong>
                </div>
                <div className="booking-info">
                  <span className="eyebrow">
                    {booking.event.category} · {booking.event.venue}
                  </span>
                  <h2>{booking.event.name}</h2>
                  <p>
                    {startsAt.toLocaleDateString(undefined, {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}{" "}
                    at{" "}
                    {startsAt.toLocaleTimeString(undefined, {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <div className="booking-summary">
                  <span
                    className={`status-pill status-pill--${booking.status}`}
                  >
                    {booking.status}
                  </span>
                  <strong>
                    {booking.tickets}{" "}
                    {booking.tickets === 1 ? "ticket" : "tickets"}
                  </strong>
                  <span className="muted">
                    ${Number(booking.total_price).toFixed(2)} total
                  </span>
                </div>
                {canCancel && (
                  <button
                    className="button button--outline booking-cancel"
                    disabled={cancelMutation.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Cancel your booking for ${booking.event.name}?`,
                        )
                      ) {
                        cancelMutation.mutate(booking.id);
                      }
                    }}
                  >
                    Cancel booking
                  </button>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-state__mark">✳</span>
          <h3>Your next story starts here.</h3>
          <p>
            You haven’t booked anything yet. Find a night worth remembering.
          </p>
          <a className="button button--primary" href="/events">
            Explore events
          </a>
        </div>
      )}
    </section>
  );
}
