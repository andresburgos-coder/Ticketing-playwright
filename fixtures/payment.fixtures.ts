/**
 * Payment fixtures for E2E testing
 * Provides test credit card data and payment scenarios
 */

export interface PaymentData {
  cardNumber: string;
  expiryDate: string;
  cvv: string;
  cardholderName: string;
}

export interface CartItem {
  eventId: string;
  eventName: string;
  ticketType: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface PaymentScenario {
  description: string;
  paymentData: PaymentData;
  expectedResult: 'success' | 'failure';
  errorMessage?: string;
}

/**
 * Valid test credit cards (standard test numbers)
 */
export const validCreditCards = {
  /**
   * Visa test card - always successful
   */
  visa: (): PaymentData => ({
    cardNumber: '4111111111111111',
    expiryDate: '12/25',
    cvv: '123',
    cardholderName: 'Juan Pérez'
  }),

  /**
   * Mastercard test card - always successful
   */
  mastercard: (): PaymentData => ({
    cardNumber: '5555555555554444',
    expiryDate: '11/26',
    cvv: '456',
    cardholderName: 'María González'
  }),

  /**
   * American Express test card - always successful
   */
  amex: (): PaymentData => ({
    cardNumber: '378282246310005',
    expiryDate: '10/27',
    cvv: '7890',
    cardholderName: 'Carlos Rodríguez'
  }),

  /**
   * Discover test card - always successful
   */
  discover: (): PaymentData => ({
    cardNumber: '6011111111111117',
    expiryDate: '09/28',
    cvv: '234',
    cardholderName: 'Ana López'
  }),

  /**
   * Alternative Visa for multi-user scenarios
   */
  visaAlternate: (): PaymentData => ({
    cardNumber: '4242424242424242',
    expiryDate: '08/29',
    cvv: '567',
    cardholderName: 'Roberto Silva'
  })
};

/**
 * Invalid credit cards for negative testing
 */
export const invalidCreditCards = {
  /**
   * Card with invalid number (fails Luhn algorithm)
   */
  invalidNumber: (): PaymentData => ({
    cardNumber: '4111111111111112', // Invalid Luhn
    expiryDate: '12/25',
    cvv: '123',
    cardholderName: 'Test User'
  }),

  /**
   * Card with expired date
   */
  expiredCard: (): PaymentData => ({
    cardNumber: '4111111111111111',
    expiryDate: '01/20', // Expired
    cvv: '123',
    cardholderName: 'Test User'
  }),

  /**
   * Card with invalid CVV
   */
  invalidCvv: (): PaymentData => ({
    cardNumber: '4111111111111111',
    expiryDate: '12/25',
    cvv: '12', // Too short
    cardholderName: 'Test User'
  }),

  /**
   * Card with empty cardholder name
   */
  emptyName: (): PaymentData => ({
    cardNumber: '4111111111111111',
    expiryDate: '12/25',
    cvv: '123',
    cardholderName: ''
  }),

  /**
   * Card with all empty fields
   */
  emptyFields: (): PaymentData => ({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: ''
  }),

  /**
   * Card number too short
   */
  shortCardNumber: (): PaymentData => ({
    cardNumber: '411111111',
    expiryDate: '12/25',
    cvv: '123',
    cardholderName: 'Test User'
  }),

  /**
   * Card number too long
   */
  longCardNumber: (): PaymentData => ({
    cardNumber: '41111111111111111111',
    expiryDate: '12/25',
    cvv: '123',
    cardholderName: 'Test User'
  }),

  /**
   * Invalid expiry date format
   */
  invalidExpiryFormat: (): PaymentData => ({
    cardNumber: '4111111111111111',
    expiryDate: '13/25', // Invalid month
    cvv: '123',
    cardholderName: 'Test User'
  })
};

/**
 * Special test cards for specific scenarios
 */
export const specialTestCards = {
  /**
   * Card that triggers insufficient funds error
   */
  insufficientFunds: (): PaymentData => ({
    cardNumber: '4000000000000002',
    expiryDate: '12/25',
    cvv: '123',
    cardholderName: 'Insufficient Funds'
  }),

  /**
   * Card that triggers processing error
   */
  processingError: (): PaymentData => ({
    cardNumber: '4000000000000127',
    expiryDate: '12/25',
    cvv: '123',
    cardholderName: 'Processing Error'
  }),

  /**
   * Card that requires 3D Secure authentication
   */
  threeDSecure: (): PaymentData => ({
    cardNumber: '4000000000003220',
    expiryDate: '12/25',
    cvv: '123',
    cardholderName: '3D Secure Test'
  }),

  /**
   * Card that times out during processing
   */
  timeoutCard: (): PaymentData => ({
    cardNumber: '4000000000006975',
    expiryDate: '12/25',
    cvv: '123',
    cardholderName: 'Timeout Test'
  })
};

/**
 * Sample cart items for payment testing
 */
export const sampleCartItems = {
  /**
   * Single VIP ticket
   */
  singleVip: (): CartItem => ({
    eventId: 'event-123',
    eventName: 'Concierto Rock Test',
    ticketType: 'VIP',
    quantity: 1,
    unitPrice: 150.00,
    subtotal: 150.00
  }),

  /**
   * Multiple general tickets
   */
  multipleGeneral: (): CartItem => ({
    eventId: 'event-456',
    eventName: 'Festival Pop Test',
    ticketType: 'GENERAL',
    quantity: 3,
    unitPrice: 50.00,
    subtotal: 150.00
  }),

  /**
   * Mixed ticket types (returns array)
   */
  mixedTickets: (): CartItem[] => [
    {
      eventId: 'event-789',
      eventName: 'Festival Jazz Test',
      ticketType: 'VIP',
      quantity: 2,
      unitPrice: 100.00,
      subtotal: 200.00
    },
    {
      eventId: 'event-789',
      eventName: 'Festival Jazz Test',
      ticketType: 'GENERAL',
      quantity: 4,
      unitPrice: 40.00,
      subtotal: 160.00
    }
  ],

  /**
   * High value purchase
   */
  highValue: (): CartItem => ({
    eventId: 'event-premium',
    eventName: 'Evento Premium Test',
    ticketType: 'VIP',
    quantity: 5,
    unitPrice: 300.00,
    subtotal: 1500.00
  }),

  /**
   * Low value purchase
   */
  lowValue: (): CartItem => ({
    eventId: 'event-budget',
    eventName: 'Evento Económico Test',
    ticketType: 'GENERAL',
    quantity: 1,
    unitPrice: 15.00,
    subtotal: 15.00
  })
};

/**
 * Payment calculation utilities
 */
export const paymentCalculations = {
  /**
   * Calculate service fee (5% of subtotal)
   */
  calculateServiceFee: (subtotal: number): number => {
    return Math.round(subtotal * 0.05 * 100) / 100;
  },

  /**
   * Calculate processing fee (fixed $5)
   */
  calculateProcessingFee: (): number => {
    return 5.00;
  },

  /**
   * Calculate total amount
   */
  calculateTotal: (subtotal: number): number => {
    const serviceFee = paymentCalculations.calculateServiceFee(subtotal);
    const processingFee = paymentCalculations.calculateProcessingFee();
    return Math.round((subtotal + serviceFee + processingFee) * 100) / 100;
  },

  /**
   * Calculate cart subtotal from items
   */
  calculateCartSubtotal: (items: CartItem[]): number => {
    return items.reduce((total, item) => total + item.subtotal, 0);
  }
};

/**
 * Complete payment scenarios for testing
 */
export const paymentScenarios: PaymentScenario[] = [
  {
    description: 'Successful Visa payment',
    paymentData: validCreditCards.visa(),
    expectedResult: 'success'
  },
  {
    description: 'Successful Mastercard payment',
    paymentData: validCreditCards.mastercard(),
    expectedResult: 'success'
  },
  {
    description: 'Failed payment - invalid card number',
    paymentData: invalidCreditCards.invalidNumber(),
    expectedResult: 'failure',
    errorMessage: 'Invalid card number'
  },
  {
    description: 'Failed payment - expired card',
    paymentData: invalidCreditCards.expiredCard(),
    expectedResult: 'failure',
    errorMessage: 'Card has expired'
  },
  {
    description: 'Failed payment - insufficient funds',
    paymentData: specialTestCards.insufficientFunds(),
    expectedResult: 'failure',
    errorMessage: 'Insufficient funds'
  },
  {
    description: 'Failed payment - processing error',
    paymentData: specialTestCards.processingError(),
    expectedResult: 'failure',
    errorMessage: 'Payment processing failed'
  }
];

/**
 * Generate random valid payment data
 */
export function generateRandomPaymentData(): PaymentData {
  const cards = [
    validCreditCards.visa(),
    validCreditCards.mastercard(),
    validCreditCards.amex(),
    validCreditCards.discover()
  ];
  
  const randomCard = cards[Math.floor(Math.random() * cards.length)];
  
  // Randomize cardholder name
  const names = ['Juan Pérez', 'María González', 'Carlos López', 'Ana Rodríguez', 'Luis Silva'];
  randomCard.cardholderName = names[Math.floor(Math.random() * names.length)];
  
  return randomCard;
}

/**
 * Generate payment data with specific amount scenario
 */
export function generatePaymentForAmount(amount: number): {
  cartItems: CartItem[];
  paymentData: PaymentData;
  expectedTotal: number;
} {
  // Create cart items that result in the desired subtotal
  const cartItems: CartItem[] = [
    {
      eventId: 'test-event',
      eventName: 'Test Event',
      ticketType: 'GENERAL',
      quantity: 1,
      unitPrice: amount,
      subtotal: amount
    }
  ];

  return {
    cartItems,
    paymentData: generateRandomPaymentData(),
    expectedTotal: paymentCalculations.calculateTotal(amount)
  };
}

/**
 * Utility to format currency for display
 */
export function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount);
}