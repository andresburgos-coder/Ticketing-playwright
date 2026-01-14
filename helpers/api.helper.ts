/**
 * API Helper for E2E Testing
 * Provides reusable API functions for Playwright tests
 */

import { Page, APIResponse, expect } from '@playwright/test';
import { EventFormData, EventInfo, TicketConfig } from '../fixtures/event.fixtures';

export interface ReservationData {
  eventId: string;
  ticketType: string;
  quantity: number;
  buyerEmail: string;
}

export interface Reservation {
  id: string;
  eventId: string;
  ticketType: string;
  quantity: number;
  status: 'PENDING' | 'CONFIRMED' | 'EXPIRED' | 'CANCELLED';
  expiresAt: string;
  totalAmount: number;
}

export interface AvailabilityInfo {
  eventId: string;
  ticketTypes: {
    type: string;
    total: number;
    available: number;
    reserved: number;
    sold: number;
  }[];
}

export interface Event {
  id: string;
  name: string;
  date: string;
  location: string;
  venueName: string;
  imageUrl?: string;
  ticketConfigurations: TicketConfig[];
  createdAt: string;
  updatedAt: string;
}

export interface ApiHelper {
  get(endpoint: string, token?: string): Promise<APIResponse>;
  post(endpoint: string, data: object, token?: string): Promise<APIResponse>;
  put(endpoint: string, data: object, token?: string): Promise<APIResponse>;
  delete(endpoint: string, token?: string): Promise<APIResponse>;
  createEvent(eventData: EventFormData, token: string): Promise<Event>;
  createReservation(reservationData: ReservationData, token: string): Promise<Reservation>;
  getEventAvailability(eventId: string): Promise<AvailabilityInfo>;
  getAllEvents(): Promise<Event[]>;
  getEventById(eventId: string): Promise<Event>;
  updateEvent(eventId: string, eventData: Partial<EventFormData>, token: string): Promise<Event>;
  deleteEvent(eventId: string, token: string): Promise<void>;
}

/**
 * API helper implementation
 */
export class ApiHelperImpl implements ApiHelper {
  private readonly apiUrl: string;
  private readonly page: Page;

  constructor(page: Page, apiUrl: string = 'https://localhost/api') {
    this.page = page;
    this.apiUrl = apiUrl;
  }

  /**
   * Performs GET request
   * @param endpoint API endpoint
   * @param token Optional authentication token
   * @returns API response
   */
  async get(endpoint: string, token?: string): Promise<APIResponse> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Get CSRF token if needed
    const csrfToken = await this.getCsrfToken();
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }

    const response = await this.page.request.get(`${this.apiUrl}${endpoint}`, {
      headers
    });

    return response;
  }

  /**
   * Performs POST request
   * @param endpoint API endpoint
   * @param data Request body data
   * @param token Optional authentication token
   * @returns API response
   */
  async post(endpoint: string, data: object, token?: string): Promise<APIResponse> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Get CSRF token if needed
    const csrfToken = await this.getCsrfToken();
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }

    const response = await this.page.request.post(`${this.apiUrl}${endpoint}`, {
      headers,
      data: JSON.stringify(data)
    });

    return response;
  }

  /**
   * Performs PUT request
   * @param endpoint API endpoint
   * @param data Request body data
   * @param token Optional authentication token
   * @returns API response
   */
  async put(endpoint: string, data: object, token?: string): Promise<APIResponse> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Get CSRF token if needed
    const csrfToken = await this.getCsrfToken();
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }

    const response = await this.page.request.put(`${this.apiUrl}${endpoint}`, {
      headers,
      data: JSON.stringify(data)
    });

    return response;
  }

  /**
   * Performs DELETE request
   * @param endpoint API endpoint
   * @param token Optional authentication token
   * @returns API response
   */
  async delete(endpoint: string, token?: string): Promise<APIResponse> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Get CSRF token if needed
    const csrfToken = await this.getCsrfToken();
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }

    const response = await this.page.request.delete(`${this.apiUrl}${endpoint}`, {
      headers
    });

    return response;
  }

  /**
   * Creates a new event
   * @param eventData Event data
   * @param token Authentication token
   * @returns Created event
   */
  async createEvent(eventData: EventFormData, token: string): Promise<Event> {
    const response = await this.post('/events', eventData, token);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to create event: ${response.status()} - ${errorText}`);
    }

    const event = await response.json();
    return event;
  }

  /**
   * Creates a reservation
   * @param reservationData Reservation data
   * @param token Authentication token
   * @returns Created reservation
   */
  async createReservation(reservationData: ReservationData, token: string): Promise<Reservation> {
    const response = await this.post('/reservations', reservationData, token);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to create reservation: ${response.status()} - ${errorText}`);
    }

    const reservation = await response.json();
    return reservation;
  }

  /**
   * Gets event availability information
   * @param eventId Event ID
   * @returns Availability information
   */
  async getEventAvailability(eventId: string): Promise<AvailabilityInfo> {
    const response = await this.get(`/events/${eventId}/availability`);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to get event availability: ${response.status()} - ${errorText}`);
    }

    const availability = await response.json();
    return availability;
  }

  /**
   * Gets all events
   * @returns Array of events
   */
  async getAllEvents(): Promise<Event[]> {
    const response = await this.get('/events');
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to get events: ${response.status()} - ${errorText}`);
    }

    const events = await response.json();
    return Array.isArray(events) ? events : events.data || [];
  }

  /**
   * Gets event by ID
   * @param eventId Event ID
   * @returns Event details
   */
  async getEventById(eventId: string): Promise<Event> {
    const response = await this.get(`/events/${eventId}`);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to get event: ${response.status()} - ${errorText}`);
    }

    const event = await response.json();
    return event;
  }

  /**
   * Updates an event
   * @param eventId Event ID
   * @param eventData Updated event data
   * @param token Authentication token
   * @returns Updated event
   */
  async updateEvent(eventId: string, eventData: Partial<EventFormData>, token: string): Promise<Event> {
    const response = await this.put(`/events/${eventId}`, eventData, token);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to update event: ${response.status()} - ${errorText}`);
    }

    const event = await response.json();
    return event;
  }

  /**
   * Deletes an event
   * @param eventId Event ID
   * @param token Authentication token
   */
  async deleteEvent(eventId: string, token: string): Promise<void> {
    const response = await this.delete(`/events/${eventId}`, token);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to delete event: ${response.status()} - ${errorText}`);
    }
  }

  /**
   * Gets user's tickets
   * @param token Authentication token
   * @returns Array of user tickets
   */
  async getUserTickets(token: string): Promise<any[]> {
    const response = await this.get('/tickets/my-tickets', token);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to get user tickets: ${response.status()} - ${errorText}`);
    }

    const tickets = await response.json();
    return Array.isArray(tickets) ? tickets : tickets.data || [];
  }

  /**
   * Processes payment for a reservation
   * @param reservationId Reservation ID
   * @param paymentData Payment information
   * @param token Authentication token
   * @returns Payment result
   */
  async processPayment(reservationId: string, paymentData: any, token: string): Promise<any> {
    const response = await this.post(`/reservations/${reservationId}/payment`, paymentData, token);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to process payment: ${response.status()} - ${errorText}`);
    }

    const result = await response.json();
    return result;
  }

  /**
   * Gets reservation by ID
   * @param reservationId Reservation ID
   * @param token Authentication token
   * @returns Reservation details
   */
  async getReservation(reservationId: string, token: string): Promise<Reservation> {
    const response = await this.get(`/reservations/${reservationId}`, token);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to get reservation: ${response.status()} - ${errorText}`);
    }

    const reservation = await response.json();
    return reservation;
  }

  /**
   * Cancels a reservation
   * @param reservationId Reservation ID
   * @param token Authentication token
   */
  async cancelReservation(reservationId: string, token: string): Promise<void> {
    const response = await this.delete(`/reservations/${reservationId}`, token);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to cancel reservation: ${response.status()} - ${errorText}`);
    }
  }

  /**
   * Gets dashboard statistics (admin only)
   * @param token Authentication token
   * @returns Dashboard stats
   */
  async getDashboardStats(token: string): Promise<any> {
    const response = await this.get('/admin/dashboard/stats', token);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to get dashboard stats: ${response.status()} - ${errorText}`);
    }

    const stats = await response.json();
    return stats;
  }

  /**
   * Gets event statistics (admin/organizer only)
   * @param eventId Event ID
   * @param token Authentication token
   * @returns Event stats
   */
  async getEventStats(eventId: string, token: string): Promise<any> {
    const response = await this.get(`/admin/events/${eventId}/stats`, token);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to get event stats: ${response.status()} - ${errorText}`);
    }

    const stats = await response.json();
    return stats;
  }

  /**
   * Validates QR code
   * @param qrToken QR token
   * @param token Authentication token
   * @returns Validation result
   */
  async validateQR(qrToken: string, token: string): Promise<any> {
    const response = await this.post('/tickets/validate-qr', { qrToken }, token);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`Failed to validate QR: ${response.status()} - ${errorText}`);
    }

    const result = await response.json();
    return result;
  }

  /**
   * Gets CSRF token from the API
   * @returns CSRF token
   */
  private async getCsrfToken(): Promise<string> {
    try {
      const response = await this.page.request.get(`${this.apiUrl}/csrf-token`);
      if (response.ok()) {
        const data = await response.json();
        return data.csrfToken || data.token || '';
      }
    } catch (error) {
      // CSRF token not available or not required
    }
    return '';
  }

  /**
   * Waits for API response with retry logic
   * @param requestFn Function that makes the API request
   * @param maxRetries Maximum number of retries
   * @param retryDelay Delay between retries in milliseconds
   * @returns API response
   */
  async waitForResponse<T>(
    requestFn: () => Promise<T>,
    maxRetries: number = 3,
    retryDelay: number = 1000
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let i = 0; i < maxRetries; i++) {
      try {
        return await requestFn();
      } catch (error) {
        lastError = error as Error;
        if (i < maxRetries - 1) {
          await this.page.waitForTimeout(retryDelay);
        }
      }
    }

    throw lastError || new Error('Request failed after retries');
  }

  /**
   * Validates API response status
   * @param response API response
   * @param expectedStatus Expected status code
   */
  async validateResponse(response: APIResponse, expectedStatus: number = 200): Promise<void> {
    expect(response.status()).toBe(expectedStatus);
    
    if (!response.ok()) {
      const errorText = await response.text();
      throw new Error(`API request failed: ${response.status()} - ${errorText}`);
    }
  }

  /**
   * Extracts error message from API response
   * @param response API response
   * @returns Error message
   */
  async getErrorMessage(response: APIResponse): Promise<string> {
    try {
      const errorData = await response.json();
      return errorData.message || errorData.error || 'Unknown error';
    } catch (error) {
      return await response.text() || 'Unknown error';
    }
  }
}

/**
 * Factory function to create API helper
 */
export function createApiHelper(page: Page, apiUrl?: string): ApiHelper {
  return new ApiHelperImpl(page, apiUrl);
}