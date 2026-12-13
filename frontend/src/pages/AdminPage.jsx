import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addSeats,
  createEvent,
  deleteEvent,
  getEvents,
  updateEvent,
} from "../api/events";
import { ApiError } from "../api/client";
import { EventCard } from "../components/EventCard";
import { AdminNavigation } from "../components/AdminNavigation";
import { useCurrentTime } from "../hooks/useCurrentTime";
const blankForm = {
  event_code: "",
  name: "",
  venue: "",
  category: "concert",
  starts_at: "",
  ticket_price: "",
  seats_available: "",
};
function localDateTime(value) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}
export function AdminPage() {
  const [form, setForm] = useState(blankForm);
  const [editing, setEditing] = useState(null);
  const [seatsTarget, setSeatsTarget] = useState(null);
  const [seats, setSeats] = useState("10");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const now = useCurrentTime();
  const eventsQuery = useQuery({
    queryKey: ["events", "admin"],
    queryFn: () => getEvents({ page: 1, page_size: 100 }),
  });
  function reportError(requestError) {
    setError(
      requestError instanceof ApiError
        ? requestError.message
        : "The request failed. Please try again.",
    );
  }
  function refreshEvents() {
    void queryClient.invalidateQueries({ queryKey: ["events"] });
  }
  const saveMutation = useMutation({
    mutationFn: ({ id, data }) =>
      id ? updateEvent(id, data) : createEvent(data),
    onSuccess: () => {
      setForm(blankForm);
      setEditing(null);
      setError("");
      setNotice(editing ? "Event details updated." : "Your event is live.");
      refreshEvents();
    },
    onError: reportError,
  });
  const deleteMutation = useMutation({
    mutationFn: deleteEvent,
    onSuccess: () => {
      setNotice("Event deleted.");
      setError("");
      refreshEvents();
    },
    onError: reportError,
  });
  const seatsMutation = useMutation({
    mutationFn: ({ id, count }) => addSeats(id, count),
    onSuccess: () => {
      setSeatsTarget(null);
      setNotice("Seat inventory updated.");
      setError("");
      refreshEvents();
    },
    onError: reportError,
  });
  function editEvent(event) {
    setEditing(event);
    setForm({
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      starts_at: localDateTime(event.starts_at),
      ticket_price: event.ticket_price,
      seats_available: String(event.seats_available),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function submitEvent(event) {
    event.preventDefault();
    setError("");
    const data = {
      event_code: form.event_code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      starts_at: new Date(form.starts_at).toISOString(),
      ticket_price: form.ticket_price,
    };
    if (!editing) data.seats_available = Number(form.seats_available);
    saveMutation.mutate({ id: editing?.id, data });
  }
  return (
    <section className="content-section admin-page">
      <div className="section-heading">
        <div>
          <p className="eyebrow">BACKSTAGE</p>
          <h1>
            Make it <em>happen.</em>
          </h1>
        </div>
        <p className="section-aside">
          Set the stage.
          <br />
          The crowd will follow.
        </p>
      </div>
      <AdminNavigation />
      <div className="admin-layout">
        <form className="admin-form" onSubmit={submitEvent}>
          <div className="admin-form__heading">
            <span className="eyebrow">
              {editing ? "UPDATE THE LINEUP" : "ADD TO THE LINEUP"}
            </span>
            <h2>{editing ? "Edit event" : "Create an event"}</h2>
          </div>
          {error && (
            <div className="alert alert--error" role="alert">
              {error}
            </div>
          )}
          {notice && (
            <div className="alert alert--notice" role="status">
              {notice}
            </div>
          )}
          <label className="field">
            <span>Event code</span>
            <input
              required
              maxLength={50}
              value={form.event_code}
              onChange={(event) =>
                setForm({ ...form, event_code: event.target.value })
              }
            />
          </label>
          <label className="field">
            <span>Event name</span>
            <input
              required
              maxLength={200}
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
            />
          </label>
          <label className="field">
            <span>Venue</span>
            <input
              required
              maxLength={200}
              value={form.venue}
              onChange={(event) =>
                setForm({ ...form, venue: event.target.value })
              }
            />
          </label>
          <div className="form-grid">
            <label className="field">
              <span>Category</span>
              <select
                value={form.category}
                onChange={(event) =>
                  setForm({ ...form, category: event.target.value })
                }
              >
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
            </label>
            <label className="field">
              <span>Ticket price</span>
              <div className="input-prefix">
                <span>$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.ticket_price}
                  onChange={(event) =>
                    setForm({ ...form, ticket_price: event.target.value })
                  }
                />
              </div>
            </label>
          </div>
          <label className="field">
            <span>Start date & time</span>
            <input
              type="datetime-local"
              required
              value={form.starts_at}
              onChange={(event) =>
                setForm({ ...form, starts_at: event.target.value })
              }
            />
          </label>
          {!editing && (
            <label className="field">
              <span>Starting seats</span>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={form.seats_available}
                onChange={(event) =>
                  setForm({ ...form, seats_available: event.target.value })
                }
              />
            </label>
          )}
          <div className="form-actions">
            {editing && (
              <button
                type="button"
                className="button button--outline"
                onClick={() => {
                  setEditing(null);
                  setForm(blankForm);
                }}
              >
                Stop editing
              </button>
            )}
            <button
              className="button button--primary"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending
                ? "Saving…"
                : editing
                  ? "Save changes"
                  : "Create event"}
            </button>
          </div>
        </form>

        <div className="admin-events">
          <div className="admin-events__heading">
            <div>
              <span className="eyebrow">YOUR PRODUCTION</span>
              <h2>Upcoming events</h2>
            </div>
            <span className="count-pill">{eventsQuery.data?.total ?? 0}</span>
          </div>
          {eventsQuery.isLoading ? (
            <div className="event-skeleton" />
          ) : eventsQuery.isError ? (
            <div className="alert alert--error" role="alert">
              {eventsQuery.error.message}
            </div>
          ) : eventsQuery.data?.items.length ? (
            <div className="admin-event-list">
              {eventsQuery.data.items.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  now={now}
                  onBook={() => undefined}
                  isAdmin
                  onEdit={editEvent}
                  onAddSeats={setSeatsTarget}
                  onDelete={(target) => {
                    if (window.confirm(`Delete “${target.name}”?`))
                      deleteMutation.mutate(target.id);
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state empty-state--compact">
              <h3>No upcoming events yet.</h3>
              <p>Use the form to put the first one on the calendar.</p>
            </div>
          )}
        </div>
      </div>

      {seatsTarget && (
        <div
          className="dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSeatsTarget(null);
          }}
        >
          <section
            className="booking-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="seat-dialog-title"
          >
            <button
              className="dialog-close"
              aria-label="Close add seats dialog"
              onClick={() => setSeatsTarget(null)}
            >
              ×
            </button>
            <p className="eyebrow">MORE ROOM IN THE HOUSE</p>
            <h2 id="seat-dialog-title">Add seats</h2>
            <p className="muted">
              {seatsTarget.name} currently has {seatsTarget.seats_available}{" "}
              seats left.
            </p>
            <label className="field">
              <span>Seats to add</span>
              <input
                type="number"
                min="1"
                step="1"
                value={seats}
                onChange={(event) => setSeats(event.target.value)}
              />
            </label>
            <button
              className="button button--primary button--wide"
              disabled={seatsMutation.isPending || Number(seats) < 1}
              onClick={() =>
                seatsMutation.mutate({
                  id: seatsTarget.id,
                  count: Number(seats),
                })
              }
            >
              {seatsMutation.isPending ? "Adding…" : "Add seats"}
            </button>
          </section>
        </div>
      )}
    </section>
  );
}
