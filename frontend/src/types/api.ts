export type UserRole = 'user' | 'admin'
export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre'
export type BookingStatus = 'confirmed' | 'cancelled'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  created_at: string
}

export interface Event {
  id: string
  event_code: string
  name: string
  venue: string
  category: EventCategory
  starts_at: string
  ticket_price: string
  seats_available: number
  created_at: string
  updated_at: string
}

export interface EventSummary {
  id: string
  event_code: string
  name: string
  venue: string
  category: EventCategory
  starts_at: string
}

export interface Booking {
  id: string
  user_id: string
  event_id: string
  tickets: number
  unit_price: string
  total_price: string
  booked_at: string
  status: BookingStatus
  cancelled_at: string | null
  event: EventSummary
}

export interface PaginatedEvents {
  items: Event[]
  total: number
  page: number
  page_size: number
}

export interface BookingList {
  items: Booking[]
}

export interface AuthResponse {
  access_token: string
  token_type: 'bearer'
  user: User
}

export interface ApiErrorBody {
  error?: {
    code?: string
    message?: string
    details?: Record<string, unknown>
  }
}
