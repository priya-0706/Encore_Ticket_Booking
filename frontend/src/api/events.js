import { apiRequest } from "./client";
function queryString(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  return params.toString();
}
export function getEvents(filters = {}) {
  const query = queryString(filters);
  const hasSearchFilters = Object.entries(filters).some(
    ([key, value]) =>
      key !== "page" &&
      key !== "page_size" &&
      value !== undefined &&
      value !== "",
  );
  const endpoint = hasSearchFilters ? "/events/search" : "/events";
  return apiRequest(`${endpoint}${query ? `?${query}` : ""}`);
}
export function getMyBookings() {
  return apiRequest("/bookings/me");
}
export function getAdminBookings() {
  return apiRequest("/bookings");
}
export function confirmBooking(bookingId) {
  return apiRequest(`/bookings/${bookingId}/confirm`, { method: "POST" });
}
export function bookTickets(eventId, tickets) {
  return apiRequest(`/events/${eventId}/book`, {
    method: "POST",
    body: JSON.stringify({ tickets }),
  });
}
export function cancelBooking(bookingId) {
  return apiRequest(`/bookings/${bookingId}/cancel`, { method: "POST" });
}
export function createEvent(event) {
  return apiRequest("/events", {
    method: "POST",
    body: JSON.stringify(event),
  });
}
export function updateEvent(eventId, changes) {
  return apiRequest(`/events/${eventId}`, {
    method: "PUT",
    body: JSON.stringify(changes),
  });
}
export function deleteEvent(eventId) {
  return apiRequest(`/events/${eventId}`, { method: "DELETE" });
}
export function addSeats(eventId, seats) {
  return apiRequest(`/events/${eventId}/add-seats`, {
    method: "POST",
    body: JSON.stringify({ seats }),
  });
}
