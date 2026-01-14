/**
 * Data generator utilities for E2E testing
 * Provides functions to generate random and unique test data
 */

import { UserRegistrationData } from '../fixtures/user.fixtures';
import { EventFormData, TicketConfig } from '../fixtures/event.fixtures';
import { PaymentData } from '../fixtures/payment.fixtures';

/**
 * Generate a unique identifier using timestamp and random string
 */
export function generateUniqueId(prefix: string = 'id'): string {
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 10);
  return `${prefix}_${timestamp}_${randomString}`;
}

/**
 * Generate a unique email address
 */
export function generateUniqueEmail(domain: string = 'example.com'): string {
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 8);
  return `test_${timestamp}_${randomString}@${domain}`;
}

/**
 * Generate a random string of specified length
 */
export function generateRandomString(length: number = 8, includeNumbers: boolean = true): string {
  const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const chars = includeNumbers ? letters + numbers : letters;
  
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Generate a random number within a range
 */
export function generateRandomNumber(min: number = 1, max: number = 100): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generate a random decimal number within a range
 */
export function generateRandomDecimal(min: number = 1, max: number = 100, decimals: number = 2): number {
  const random = Math.random() * (max - min) + min;
  return Math.round(random * Math.pow(10, decimals)) / Math.pow(10, decimals);
}

/**
 * Generate a random date within a range
 */
export function generateRandomDate(daysFromNow: number = 30, maxDaysFromNow: number = 365): Date {
  const minDate = new Date();
  minDate.setDate(minDate.getDate() + daysFromNow);
  
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + maxDaysFromNow);
  
  const randomTime = minDate.getTime() + Math.random() * (maxDate.getTime() - minDate.getTime());
  return new Date(randomTime);
}

/**
 * Generate a random future date formatted for HTML datetime-local input
 */
export function generateRandomFutureDate(minDaysFromNow: number = 1, maxDaysFromNow: number = 90): string {
  const date = generateRandomDate(minDaysFromNow, maxDaysFromNow);
  
  // Set random hour between 10 AM and 11 PM
  const hour = generateRandomNumber(10, 23);
  const minute = generateRandomNumber(0, 59);
  
  date.setHours(hour, minute, 0, 0);
  
  // Format as YYYY-MM-DDTHH:MM
  return date.toISOString().slice(0, 16);
}

/**
 * Generate random user data
 */
export function generateRandomUserData(): UserRegistrationData {
  const firstNames = ['Juan', 'María', 'Carlos', 'Ana', 'Luis', 'Carmen', 'José', 'Laura', 'Miguel', 'Sofia'];
  const lastNames = ['García', 'Rodríguez', 'González', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Pérez', 'Gómez', 'Martín'];
  
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  
  return {
    email: generateUniqueEmail(),
    password: generateRandomPassword(),
    firstName,
    lastName
  };
}

/**
 * Generate a random secure password
 */
export function generateRandomPassword(length: number = 12): string {
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const symbols = '!@#$%^&*';
  
  // Ensure at least one character from each category
  let password = '';
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];
  
  // Fill the rest randomly
  const allChars = lowercase + uppercase + numbers + symbols;
  for (let i = password.length; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }
  
  // Shuffle the password
  return password.split('').sort(() => Math.random() - 0.5).join('');
}

/**
 * Generate random event data
 */
export function generateRandomEventData(): EventFormData {
  const eventTypes = ['Concierto', 'Festival', 'Obra de Teatro', 'Partido', 'Conferencia', 'Exposición'];
  const genres = ['Rock', 'Pop', 'Jazz', 'Clásico', 'Electrónico', 'Folk', 'Reggae', 'Hip Hop'];
  const venues = [
    'Estadio Nacional',
    'Arena Lima',
    'Teatro Municipal',
    'Centro de Convenciones',
    'Auditorio Nacional',
    'Coliseo Cerrado',
    'Plaza de Armas',
    'Parque de la Exposición'
  ];
  
  const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
  const genre = genres[Math.floor(Math.random() * genres.length)];
  const venue = venues[Math.floor(Math.random() * venues.length)];
  
  const name = `${eventType} ${genre} ${generateRandomString(4)}`;
  const location = `${venue} - ${generateRandomString(6)}`;
  
  return {
    name,
    date: generateRandomFutureDate(),
    location,
    venueName: venue,
    ticketConfigurations: generateRandomTicketConfigurations()
  };
}

/**
 * Generate random ticket configurations
 */
export function generateRandomTicketConfigurations(): TicketConfig[] {
  const ticketTypes: Array<'VIP' | 'GENERAL' | 'EARLY_BIRD'> = ['VIP', 'GENERAL', 'EARLY_BIRD'];
  const configurations: TicketConfig[] = [];
  
  // Always include at least GENERAL tickets
  configurations.push({
    type: 'GENERAL',
    price: generateRandomDecimal(20, 100),
    currency: 'USD',
    quantity: generateRandomNumber(100, 1000)
  });
  
  // Randomly add VIP tickets (70% chance)
  if (Math.random() > 0.3) {
    configurations.push({
      type: 'VIP',
      price: generateRandomDecimal(100, 500),
      currency: 'USD',
      quantity: generateRandomNumber(50, 200)
    });
  }
  
  // Randomly add EARLY_BIRD tickets (50% chance)
  if (Math.random() > 0.5) {
    configurations.push({
      type: 'EARLY_BIRD',
      price: generateRandomDecimal(15, 80),
      currency: 'USD',
      quantity: generateRandomNumber(100, 300)
    });
  }
  
  return configurations;
}

/**
 * Generate random payment data
 */
export function generateRandomPaymentData(): PaymentData {
  const cardNumbers = [
    '4111111111111111', // Visa
    '5555555555554444', // Mastercard
    '378282246310005',  // Amex
    '6011111111111117'  // Discover
  ];
  
  const names = [
    'Juan Pérez',
    'María González',
    'Carlos Rodríguez',
    'Ana López',
    'Luis Silva',
    'Carmen Martínez',
    'José García',
    'Laura Fernández'
  ];
  
  // Generate future expiry date
  const currentYear = new Date().getFullYear();
  const expiryYear = currentYear + generateRandomNumber(1, 5);
  const expiryMonth = generateRandomNumber(1, 12).toString().padStart(2, '0');
  
  return {
    cardNumber: cardNumbers[Math.floor(Math.random() * cardNumbers.length)],
    expiryDate: `${expiryMonth}/${expiryYear.toString().slice(-2)}`,
    cvv: generateRandomNumber(100, 999).toString(),
    cardholderName: names[Math.floor(Math.random() * names.length)]
  };
}

/**
 * Generate random phone number
 */
export function generateRandomPhoneNumber(countryCode: string = '+51'): string {
  const areaCode = generateRandomNumber(900, 999);
  const number = generateRandomNumber(100000, 999999);
  return `${countryCode} ${areaCode} ${number}`;
}

/**
 * Generate random address
 */
export function generateRandomAddress(): {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
} {
  const streets = ['Av. Javier Prado', 'Av. Arequipa', 'Av. Brasil', 'Jr. de la Unión', 'Av. Salaverry'];
  const cities = ['Lima', 'Callao', 'Miraflores', 'San Isidro', 'Barranco'];
  const states = ['Lima', 'Callao', 'Lima Metropolitana'];
  
  return {
    street: `${streets[Math.floor(Math.random() * streets.length)]} ${generateRandomNumber(100, 9999)}`,
    city: cities[Math.floor(Math.random() * cities.length)],
    state: states[Math.floor(Math.random() * states.length)],
    zipCode: generateRandomNumber(10000, 99999).toString(),
    country: 'Perú'
  };
}

/**
 * Generate random boolean with specified probability
 */
export function generateRandomBoolean(probabilityTrue: number = 0.5): boolean {
  return Math.random() < probabilityTrue;
}

/**
 * Select random item from array
 */
export function selectRandomFromArray<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

/**
 * Generate multiple random items from array (without duplicates)
 */
export function selectMultipleRandomFromArray<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, array.length));
}

/**
 * Generate random test data based on type
 */
export function generateTestData(type: 'user' | 'event' | 'payment'): UserRegistrationData | EventFormData | PaymentData {
  switch (type) {
    case 'user':
      return generateRandomUserData();
    case 'event':
      return generateRandomEventData();
    case 'payment':
      return generateRandomPaymentData();
    default:
      throw new Error(`Unknown test data type: ${type}`);
  }
}

/**
 * Generate batch of test data
 */
export function generateBatchTestData<T>(
  generator: () => T,
  count: number
): T[] {
  const batch: T[] = [];
  for (let i = 0; i < count; i++) {
    batch.push(generator());
  }
  return batch;
}

/**
 * Generate test data with constraints
 */
export function generateConstrainedData(constraints: {
  emailDomain?: string;
  passwordLength?: number;
  eventDateRange?: { min: number; max: number };
  ticketPriceRange?: { min: number; max: number };
}): {
  user: UserRegistrationData;
  event: EventFormData;
  payment: PaymentData;
} {
  const user = generateRandomUserData();
  if (constraints.emailDomain) {
    user.email = generateUniqueEmail(constraints.emailDomain);
  }
  if (constraints.passwordLength) {
    user.password = generateRandomPassword(constraints.passwordLength);
  }

  const event = generateRandomEventData();
  if (constraints.eventDateRange) {
    event.date = generateRandomFutureDate(
      constraints.eventDateRange.min,
      constraints.eventDateRange.max
    );
  }
  if (constraints.ticketPriceRange) {
    event.ticketConfigurations = event.ticketConfigurations.map(config => ({
      ...config,
      price: generateRandomDecimal(
        constraints.ticketPriceRange!.min,
        constraints.ticketPriceRange!.max
      )
    }));
  }

  const payment = generateRandomPaymentData();

  return { user, event, payment };
}

/**
 * Utility to wait for a random amount of time (for realistic user simulation)
 */
export function generateRandomDelay(minMs: number = 500, maxMs: number = 2000): number {
  return generateRandomNumber(minMs, maxMs);
}

/**
 * Generate realistic typing delays for form filling
 */
export function generateTypingDelays(textLength: number): number[] {
  const delays: number[] = [];
  for (let i = 0; i < textLength; i++) {
    // Simulate realistic typing speed (50-150ms between keystrokes)
    delays.push(generateRandomNumber(50, 150));
  }
  return delays;
}