import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { bookTickets, getEvents } from "../api/events";
import { ApiError } from "../api/client";
import { EventCard } from "../components/EventCard";
import { useCurrentTime } from "../hooks/useCurrentTime";
const emptyFilters = { page: 1, page_size: 9 };
export function EventsPage() {
  const [draft, setDraft] = useState({});
  const [filters, setFilters] = useState(emptyFilters);
  const [notice, setNotice] = useState("");
  const queryClient = useQueryClient();
  const now = useCurrentTime();
  const eventsQuery = useQuery({
    queryKey: ["events", filters],
    queryFn: () => getEvents(filters),
  });
  const bookingMutation = useMutation({
    mutationFn: ({ eventId, tickets }) => bookTickets(eventId, tickets),
    onSuccess: () => {
      setNotice("Booking requested. It will be confirmed by an administrator.");
      void queryClient.invalidateQueries({ queryKey: ["events"] });
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (error) =>
      setNotice(
        error instanceof ApiError
          ? error.message
          : "Booking failed. Please try again.",
      ),
  });
  function search(event) {
    event.preventDefault();
    setFilters({ ...draft, page: 1, page_size: 9 });
    setNotice("");
  }
  function clearSearch() {
    setDraft({});
    setFilters(emptyFilters);
  }
  const page = eventsQuery.data?.page ?? 1;
  const totalPages = Math.max(
    1,
    Math.ceil((eventsQuery.data?.total ?? 0) / (filters.page_size ?? 9)),
  );
  return (
    <>
      <section className="hero-panel">
        <div className="hero-panel__copy">
          <p className="eyebrow eyebrow--light">YOUR CITY, YOUR SCENE</p>
          <h1>
            Find your
            <br />
            kind of <em>night.</em>
          </h1>
          <p>
            From front-row feelings to little-known gems.
            <br />
            Your next “you had to be there” starts here.
          </p>
          <a className="button button--light" href="#event-list">
            Explore events <span aria-hidden="true">↓</span>
          </a>
        </div>
        <div className="hero-panel__art" aria-hidden="true">
          <div className="hero-sun" />
          <div className="hero-disc hero-disc--one" />
          <div className="hero-disc hero-disc--two" />
          <div className="hero-ticket">
            TONIGHT
            <br />
            <span>IS YOURS</span>
          </div>
          <span className="hero-spark hero-spark--one">✳</span>
          <span className="hero-spark hero-spark--two">✳</span>
        </div>
        <div className="hero-panel__index">01 / DISCOVER</div>
      </section>

      <section className="discovery-section" id="event-list">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE GOOD STUFF</p>
            <h2>
              Coming up <em>soon.</em>
            </h2>
          </div>
          <p className="section-aside">
            The calendar’s looking good.
            <br />
            Find something that feels like you.
          </p>
        </div>
        <form className="filter-bar" onSubmit={search}>
          <label className="filter-search">
            <span className="sr-only">Search events by name</span>
            <span className="search-icon" aria-hidden="true">
              ⌕
            </span>
            <input
              placeholder="Artist, event, or venue"
              value={draft.q ?? ""}
              onChange={(event) =>
                setDraft({ ...draft, q: event.target.value })
              }
            />
          </label>
          <label className="filter-control">
            <span className="sr-only">Event category</span>
            <select
              value={draft.category ?? ""}
              onChange={(event) =>
                setDraft({ ...draft, category: event.target.value })
              }
            >
              <option value="">All categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </label>
          <label className="filter-control">
            <span className="sr-only">Venue</span>
            <input
              placeholder="Venue"
              value={draft.venue ?? ""}
              onChange={(event) =>
                setDraft({ ...draft, venue: event.target.value })
              }
            />
          </label>
          <label className="filter-control">
            <span className="sr-only">Events starting after</span>
            <input
              type="date"
              aria-label="Events starting after"
              value={draft.date_from?.slice(0, 10) ?? ""}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  date_from: event.target.value
                    ? `${event.target.value}T00:00:00Z`
                    : "",
                })
              }
            />
          </label>
          <label className="filter-control">
            <span className="sr-only">Events starting before</span>
            <input
              type="date"
              aria-label="Events starting before"
              value={draft.date_to?.slice(0, 10) ?? ""}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  date_to: event.target.value
                    ? `${event.target.value}T23:59:59Z`
                    : "",
                })
              }
            />
          </label>
          <label className="filter-control filter-price">
            <span className="sr-only">Minimum ticket price</span>
            <span className="muted">$</span>
            <input
              type="number"
              min="0"
              placeholder="Min price"
              value={draft.price_min ?? ""}
              onChange={(event) =>
                setDraft({ ...draft, price_min: event.target.value })
              }
            />
          </label>
          <label className="filter-control filter-price">
            <span className="sr-only">Maximum ticket price</span>
            <span className="muted">$</span>
            <input
              type="number"
              min="0"
              placeholder="Max price"
              value={draft.price_max ?? ""}
              onChange={(event) =>
                setDraft({ ...draft, price_max: event.target.value })
              }
            />
          </label>
          <button className="button button--primary filter-submit">
            Search
          </button>
          {(filters.q ||
            filters.category ||
            filters.venue ||
            filters.date_from ||
            filters.date_to ||
            filters.price_min ||
            filters.price_max) && (
            <button
              type="button"
              className="filter-clear"
              onClick={clearSearch}
            >
              Clear
            </button>
          )}
        </form>

        {notice && (
          <div className="alert alert--notice" role="status">
            {notice}
            <button onClick={() => setNotice("")} aria-label="Dismiss message">
              ×
            </button>
          </div>
        )}
        {eventsQuery.isLoading ? (
          <div className="event-grid" aria-label="Loading events">
            {Array.from({ length: 6 }, (_, index) => (
              <div className="event-skeleton" key={index} />
            ))}
          </div>
        ) : eventsQuery.isError ? (
          <div className="empty-state" role="alert">
            <span className="empty-state__mark">!</span>
            <h3>Couldn’t load the events</h3>
            <p>
              {eventsQuery.error instanceof Error
                ? eventsQuery.error.message
                : "Please try again."}
            </p>
            <button
              className="button button--outline"
              onClick={() => void eventsQuery.refetch()}
            >
              Try again
            </button>
          </div>
        ) : eventsQuery.data?.items.length ? (
          <>
            <div className="results-meta">
              <span>
                {eventsQuery.data.total}{" "}
                {eventsQuery.data.total === 1 ? "event" : "events"} to explore
              </span>
              <span>
                Showing page {page} of {totalPages}
              </span>
            </div>
            <div className="event-grid">
              {eventsQuery.data.items.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  now={now}
                  onBook={(eventId, tickets) =>
                    bookingMutation.mutate({ eventId, tickets })
                  }
                  isBooking={bookingMutation.isPending}
                />
              ))}
            </div>
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="button button--outline"
                  disabled={page <= 1}
                  onClick={() => setFilters({ ...filters, page: page - 1 })}
                >
                  ← Previous
                </button>
                <span>
                  {page} / {totalPages}
                </span>
                <button
                  className="button button--outline"
                  disabled={page >= totalPages}
                  onClick={() => setFilters({ ...filters, page: page + 1 })}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="empty-state">
            <span className="empty-state__mark">✳</span>
            <h3>Nothing on this page. Yet.</h3>
            <p>Try a different search or check back soon for something good.</p>
            {(filters.q ||
              filters.category ||
              filters.venue ||
              filters.date_from ||
              filters.date_to ||
              filters.price_min ||
              filters.price_max) && (
              <button className="button button--outline" onClick={clearSearch}>
                Clear filters
              </button>
            )}
          </div>
        )}
      </section>
      <section className="closing-banner">
        <span className="eyebrow eyebrow--light">MAKE A NIGHT OF IT</span>
        <p>
          Good plans don’t
          <br />
          <em>make themselves.</em>
        </p>
        <a href="#event-list" className="text-link">
          Find your next event <span aria-hidden="true">↗</span>
        </a>
      </section>
    </>
  );
}
