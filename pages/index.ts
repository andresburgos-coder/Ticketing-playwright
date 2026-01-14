/**
 * Page Objects Index
 * Exports all page objects for easy importing
 */

// Authentication Pages
export { LoginPage } from './login.page';
export { RegisterPage, type UserRegistrationData } from './register.page';

// Event Pages
export { EventListPage } from './event-list.page';
export { EventDetailPage, type EventInfo, type TicketConfig } from './event-detail.page';
export { EventFormPage, type EventFormData } from './event-form.page';

// Checkout Pages
export { CheckoutPage, type CartItem, type PaymentData } from './checkout.page';
export { ConfirmationPage, type TicketInfo, type OrderSummary } from './confirmation.page';
export { MyTicketsPage, type TicketDetails, type TicketFilter } from './my-tickets.page';

// Re-export common types with aliases to avoid conflicts
export type { UserRegistrationData as UserData } from './register.page';
export type { EventInfo as EventDetails, TicketConfig as TicketConfiguration } from './event-detail.page';
export type { EventFormData as EventForm } from './event-form.page';
export type { CartItem as CheckoutItem, PaymentData as PaymentInfo } from './checkout.page';
export type { TicketInfo as Ticket } from './confirmation.page';
export type { TicketDetails as UserTicket } from './my-tickets.page';