import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError } from "../api/client";
import { confirmBooking, getAdminBookings } from "../api/events";
import { AdminNavigation } from "../components/AdminNavigation";

export function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState("");
  const bookingsQuery = useQuery({
    queryKey: ["admin-bookings"],
    queryFn: getAdminBookings,
  });
  const confirmMutation = useMutation({
    mutationFn: confirmBooking,
    onSuccess: () => {
      setNotice("Booking confirmed.");
      void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (error) =>
      setNotice(
        error instanceof ApiError
          ? error.message
          : "Could not confirm this booking.",
      ),
  });
  const pendingCount =
    bookingsQuery.data?.items.filter((booking) => booking.status === "pending")
      .length ?? 0;

  return (
    <section className="content-section admin-page">
      <div className="section-heading">
        <div>
          <p className="eyebrow">BACKSTAGE</p>
          <h1>
            Booking <em>requests.</em>
          </h1>
        </div>
        <p className="section-aside">
          Review requests
          <br />
          and confirm the plans.
        </p>
      </div>
      <AdminNavigation />
      {notice && (
        <div className="alert alert--notice" role="status">
          {notice}
        </div>
      )}
      <div className="admin-events__heading admin-bookings-heading">
        <div>
          <span className="eyebrow">TICKET DESK</span>
          <h2>All bookings</h2>
        </div>
        <span className="count-pill">{pendingCount} pending</span>
      </div>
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
            return (
              <article
                className="booking-card admin-booking-card"
                key={booking.id}
              >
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
                    Requested by {booking.customer.name} (
                    {booking.customer.email})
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
                {booking.status === "pending" && (
                  <button
                    className="button button--primary admin-confirm"
                    disabled={confirmMutation.isPending}
                    onClick={() => confirmMutation.mutate(booking.id)}
                  >
                    {confirmMutation.isPending ? "Confirming…" : "Confirm"}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <h3>No booking requests yet.</h3>
          <p>New customer bookings will appear here for confirmation.</p>
        </div>
      )}
    </section>
  );
}
