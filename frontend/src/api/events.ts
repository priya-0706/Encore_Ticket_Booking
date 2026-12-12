import { apiRequest } from './client'
import type { Booking, BookingList, Event, PaginatedEvents } from '../types/api'

export interface EventFilters {
  q?: string
  venue?: string
  category?: string
  date_from?: string
  date_to?: string
  price_min?: string
  price_max?: string
  page?: number
  page_size?: number
}

function queryString(filters: EventFilters) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value))
  })
  return params.toString()
}

export function getEvents(filters: EventFilters = {}) {
  const query = queryString(filters)
  return apiRequest<PaginatedEvents>(`/events${query ? `?${query}` : ''}`)
}

export function getMyBookings() {
  return apiRequest<BookingList>('/bookings/me')
}

export function bookTickets(eventId: string, tickets: number) {
  return apiRequest<Booking>(`/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify({ tickets }),
  })
}

export function cancelBooking(bookingId: string) {
  return apiRequest<Booking>(`/bookings/${bookingId}/cancel`, { method: 'POST' })
}

export type EventInput = Omit<Event, 'id' | 'created_at' | 'updated_at'>

export function createEvent(event: EventInput) {
  return apiRequest<Event>('/events', {
    method: 'POST',
    body: JSON.stringify(event),
  })
}

export function updateEvent(eventId: string, changes: Partial<EventInput>) {
  return apiRequest<Event>(`/events/${eventId}`, {
    method: 'PUT',
    body: JSON.stringify(changes),
  })
}

export function deleteEvent(eventId: string) {
  return apiRequest<void>(`/events/${eventId}`, { method: 'DELETE' })
}

export function addSeats(eventId: string, seats: number) {
  return apiRequest<Event>(`/events/${eventId}/add-seats`, {
    method: 'POST',
    body: JSON.stringify({ seats }),
  })
}
