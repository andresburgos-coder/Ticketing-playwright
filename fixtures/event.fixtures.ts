/**
 * Event fixtures for E2E testing
 * Provides predefined event data and ticket configurations
 */

export interface TicketConfig {
  type: 'VIP' | 'GENERAL' | 'EARLY_BIRD';
  price: number;
  currency: string;
  quantity: number;
}

export interface EventFormData {
  name: string;
  date: string;
  location: string;
  venueName: string;
  imageUrl?: string;
  ticketConfigurations: TicketConfig[];
}

export interface EventInfo {
  id: string;
  name: string;
  date: string;
  location: string;
  venueName: string;
  ticketConfigurations: TicketConfig[];
}

/**
 * Generates a unique event name with timestamp
 */
export function generateUniqueEventName(prefix: string = 'Test Event'): string {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 6);
  return `${prefix} ${timestamp} ${randomSuffix}`;
}

/**
 * Generates a future date for events (between 1 and 90 days from now)
 */
export function generateFutureDate(daysFromNow: number = 30): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(20, 0, 0, 0); // Set to 8 PM
  return date.toISOString().slice(0, 16); // Format: YYYY-MM-DDTHH:MM
}

/**
 * Standard ticket configurations
 */
export const ticketConfigurations = {
  /**
   * VIP ticket configuration
   */
  vip: (): TicketConfig => ({
    type: 'VIP',
    price: 150.00,
    currency: 'USD',
    quantity: 100
  }),

  /**
   * General admission ticket configuration
   */
  general: (): TicketConfig => ({
    type: 'GENERAL',
    price: 50.00,
    currency: 'USD',
    quantity: 500
  }),

  /**
   * Early bird ticket configuration
   */
  earlyBird: (): TicketConfig => ({
    type: 'EARLY_BIRD',
    price: 35.00,
    currency: 'USD',
    quantity: 200
  }),

  /**
   * High-priced VIP for premium events
   */
  premiumVip: (): TicketConfig => ({
    type: 'VIP',
    price: 300.00,
    currency: 'USD',
    quantity: 50
  }),

  /**
   * Budget general tickets
   */
  budgetGeneral: (): TicketConfig => ({
    type: 'GENERAL',
    price: 25.00,
    currency: 'USD',
    quantity: 1000
  }),

  /**
   * Limited availability VIP
   */
  limitedVip: (): TicketConfig => ({
    type: 'VIP',
    price: 200.00,
    currency: 'USD',
    quantity: 10
  })
};

/**
 * Concert event fixtures
 */
export const concertFixtures = {
  /**
   * Rock concert with multiple ticket types
   */
  rockConcert: (): EventFormData => ({
    name: generateUniqueEventName('Concierto Rock'),
    date: generateFutureDate(45),
    location: 'Estadio Nacional',
    venueName: 'Estadio Nacional de Lima',
    ticketConfigurations: [
      ticketConfigurations.vip(),
      ticketConfigurations.general()
    ]
  }),

  /**
   * Pop concert with early bird pricing
   */
  popConcert: (): EventFormData => ({
    name: generateUniqueEventName('Festival Pop'),
    date: generateFutureDate(60),
    location: 'Arena Lima',
    venueName: 'Arena Lima Norte',
    ticketConfigurations: [
      ticketConfigurations.earlyBird(),
      ticketConfigurations.general(),
      ticketConfigurations.vip()
    ]
  }),

  /**
   * Jazz festival with premium pricing
   */
  jazzFestival: (): EventFormData => ({
    name: generateUniqueEventName('Festival de Jazz'),
    date: generateFutureDate(30),
    location: 'Centro de Convenciones',
    venueName: 'Centro de Convenciones Lima',
    ticketConfigurations: [
      ticketConfigurations.premiumVip(),
      ticketConfigurations.general()
    ]
  }),

  /**
   * Small venue acoustic concert
   */
  acousticConcert: (): EventFormData => ({
    name: generateUniqueEventName('Concierto Acústico'),
    date: generateFutureDate(15),
    location: 'Teatro Municipal',
    venueName: 'Teatro Municipal de Lima',
    ticketConfigurations: [
      ticketConfigurations.limitedVip(),
      {
        type: 'GENERAL',
        price: 40.00,
        currency: 'USD',
        quantity: 150
      }
    ]
  })
};

/**
 * Sports event fixtures
 */
export const sportsFixtures = {
  /**
   * Football match
   */
  footballMatch: (): EventFormData => ({
    name: generateUniqueEventName('Partido de Fútbol'),
    date: generateFutureDate(20),
    location: 'Estadio Monumental',
    venueName: 'Estadio Monumental U',
    ticketConfigurations: [
      {
        type: 'VIP',
        price: 80.00,
        currency: 'USD',
        quantity: 200
      },
      ticketConfigurations.general()
    ]
  }),

  /**
   * Basketball game
   */
  basketballGame: (): EventFormData => ({
    name: generateUniqueEventName('Juego de Básquet'),
    date: generateFutureDate(25),
    location: 'Coliseo Dibós',
    venueName: 'Coliseo Eduardo Dibós',
    ticketConfigurations: [
      ticketConfigurations.vip(),
      ticketConfigurations.general()
    ]
  })
};

/**
 * Cultural event fixtures
 */
export const culturalFixtures = {
  /**
   * Theater play
   */
  theaterPlay: (): EventFormData => ({
    name: generateUniqueEventName('Obra de Teatro'),
    date: generateFutureDate(40),
    location: 'Teatro Segura',
    venueName: 'Teatro Felipe Pardo y Aliaga',
    ticketConfigurations: [
      {
        type: 'VIP',
        price: 60.00,
        currency: 'USD',
        quantity: 50
      },
      {
        type: 'GENERAL',
        price: 30.00,
        currency: 'USD',
        quantity: 200
      }
    ]
  }),

  /**
   * Art exhibition
   */
  artExhibition: (): EventFormData => ({
    name: generateUniqueEventName('Exposición de Arte'),
    date: generateFutureDate(35),
    location: 'Museo de Arte',
    venueName: 'Museo de Arte de Lima',
    ticketConfigurations: [
      {
        type: 'GENERAL',
        price: 15.00,
        currency: 'USD',
        quantity: 300
      }
    ]
  })
};

/**
 * Events for specific testing scenarios
 */
export const testScenarioFixtures = {
  /**
   * Event with sold out VIP tickets (for availability testing)
   */
  soldOutVipEvent: (): EventFormData => ({
    name: generateUniqueEventName('Evento VIP Agotado'),
    date: generateFutureDate(50),
    location: 'Venue Exclusivo',
    venueName: 'Venue Exclusivo Lima',
    ticketConfigurations: [
      {
        type: 'VIP',
        price: 200.00,
        currency: 'USD',
        quantity: 0 // Sold out
      },
      ticketConfigurations.general()
    ]
  }),

  /**
   * Event with only one ticket available (for edge case testing)
   */
  lastTicketEvent: (): EventFormData => ({
    name: generateUniqueEventName('Último Ticket'),
    date: generateFutureDate(10),
    location: 'Venue Pequeño',
    venueName: 'Venue Pequeño Lima',
    ticketConfigurations: [
      {
        type: 'GENERAL',
        price: 50.00,
        currency: 'USD',
        quantity: 1
      }
    ]
  }),

  /**
   * Event with high capacity for load testing
   */
  highCapacityEvent: (): EventFormData => ({
    name: generateUniqueEventName('Evento Masivo'),
    date: generateFutureDate(90),
    location: 'Estadio Nacional',
    venueName: 'Estadio Nacional del Perú',
    ticketConfigurations: [
      {
        type: 'VIP',
        price: 100.00,
        currency: 'USD',
        quantity: 1000
      },
      {
        type: 'GENERAL',
        price: 40.00,
        currency: 'USD',
        quantity: 10000
      }
    ]
  }),

  /**
   * Event happening soon (for urgency testing)
   */
  urgentEvent: (): EventFormData => ({
    name: generateUniqueEventName('Evento Urgente'),
    date: generateFutureDate(1), // Tomorrow
    location: 'Centro de Eventos',
    venueName: 'Centro de Eventos Lima',
    ticketConfigurations: [
      ticketConfigurations.general()
    ]
  })
};

/**
 * Invalid event data for negative testing
 */
export const invalidEventFixtures = {
  /**
   * Event with empty required fields
   */
  emptyFields: (): EventFormData => ({
    name: '',
    date: '',
    location: '',
    venueName: '',
    ticketConfigurations: []
  }),

  /**
   * Event with past date
   */
  pastDate: (): EventFormData => ({
    name: generateUniqueEventName('Evento Pasado'),
    date: '2020-01-01T20:00',
    location: 'Venue Test',
    venueName: 'Venue Test Lima',
    ticketConfigurations: [ticketConfigurations.general()]
  }),

  /**
   * Event without ticket configurations
   */
  noTickets: (): EventFormData => ({
    name: generateUniqueEventName('Sin Tickets'),
    date: generateFutureDate(30),
    location: 'Venue Test',
    venueName: 'Venue Test Lima',
    ticketConfigurations: []
  }),

  /**
   * Event with invalid ticket prices
   */
  invalidPrices: (): EventFormData => ({
    name: generateUniqueEventName('Precios Inválidos'),
    date: generateFutureDate(30),
    location: 'Venue Test',
    venueName: 'Venue Test Lima',
    ticketConfigurations: [
      {
        type: 'GENERAL',
        price: -10.00, // Negative price
        currency: 'USD',
        quantity: 100
      }
    ]
  })
};

/**
 * Utility function to create a complete event with all ticket types
 */
export function createCompleteEvent(namePrefix: string = 'Evento Completo'): EventFormData {
  return {
    name: generateUniqueEventName(namePrefix),
    date: generateFutureDate(45),
    location: 'Venue Completo',
    venueName: 'Venue Completo Lima',
    ticketConfigurations: [
      ticketConfigurations.earlyBird(),
      ticketConfigurations.general(),
      ticketConfigurations.vip()
    ]
  };
}

/**
 * Utility function to create events in batch for load testing
 */
export function generateBatchEvents(count: number, eventType: 'concert' | 'sports' | 'cultural' = 'concert'): EventFormData[] {
  const events: EventFormData[] = [];
  
  for (let i = 0; i < count; i++) {
    let event: EventFormData;
    
    switch (eventType) {
      case 'sports':
        event = sportsFixtures.footballMatch();
        break;
      case 'cultural':
        event = culturalFixtures.theaterPlay();
        break;
      default:
        event = concertFixtures.rockConcert();
    }
    
    // Modify name to include batch index
    event.name = `${event.name} Batch ${i}`;
    events.push(event);
  }
  
  return events;
}