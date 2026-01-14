import { Page, Locator } from '@playwright/test';

/**
 * Event information interface
 */
export interface EventInfo {
  id: string;
  name: string;
  date: string;
  location: string;
  venueName: string;
  ticketConfigurations: TicketConfig[];
}

/**
 * Ticket configuration interface
 */
export interface TicketConfig {
  type: 'VIP' | 'GENERAL' | 'EARLY_BIRD';
  price: number;
  currency: string;
  quantity: number;
}

/**
 * Page Object Model for the Event Detail page
 * Handles all interactions with event details, ticket selection, and cart operations
 */
export class EventDetailPage {
  readonly page: Page;
  
  // Locators
  readonly eventTitle: Locator;
  readonly eventDate: Locator;
  readonly eventLocation: Locator;
  readonly eventVenue: Locator;
  readonly eventImage: Locator;
  readonly ticketTypeCards: Locator;
  readonly quantitySelectors: Locator;
  readonly addToCartButton: Locator;
  readonly buyButton: Locator;
  readonly availabilityDisplay: Locator;
  readonly priceDisplay: Locator;
  readonly totalDisplay: Locator;
  readonly backButton: Locator;
  readonly loadingSpinner: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    
    // Initialize locators based on common event detail patterns
    this.eventTitle = page.locator('.event-title, .event-name, h1, h2, [data-testid="event-title"]');
    this.eventDate = page.locator('.event-date, .date, .event-time, [data-testid="event-date"]');
    this.eventLocation = page.locator('.event-location, .location, [data-testid="event-location"]');
    this.eventVenue = page.locator('.event-venue, .venue, .venue-name, [data-testid="event-venue"]');
    this.eventImage = page.locator('.event-image, .event-photo, img[alt*="event"], [data-testid="event-image"]');
    this.ticketTypeCards = page.locator('.ticket-type, .ticket-card, .ticket-option, [data-testid="ticket-type"]');
    this.quantitySelectors = page.locator('input[type="number"], .quantity-selector, .qty-input, [data-testid="quantity"]');
    this.addToCartButton = page.locator('button:has-text("Agregar"), button:has-text("Add"), [data-testid="add-to-cart"]');
    this.buyButton = page.locator('button:has-text("Comprar"), button:has-text("Buy"), button:has-text("Checkout"), [data-testid="buy-button"]');
    this.availabilityDisplay = page.locator('.availability, .available, .stock, [data-testid="availability"]');
    this.priceDisplay = page.locator('.price, .ticket-price, .cost, [data-testid="price"]');
    this.totalDisplay = page.locator('.total, .total-price, .cart-total, [data-testid="total"]');
    this.backButton = page.locator('button:has-text("Volver"), button:has-text("Back"), .back-button, [data-testid="back"]');
    this.loadingSpinner = page.locator('.loading, .spinner, [data-testid="loading"], .loader');
    this.errorMessage = page.locator('.error, .alert-danger, [data-testid="error-message"], .error-message');
  }

  /**
   * Navigate to a specific event detail page
   * @param eventId - ID of the event to view
   */
  async goto(eventId: string): Promise<void> {
    await this.page.goto(`/events/${eventId}`);
    await this.page.waitForLoadState('networkidle');
    await this.waitForEventLoaded();
  }

  /**
   * Navigate to event detail by URL path
   * @param path - Full path to the event detail page
   */
  async gotoByPath(path: string): Promise<void> {
    await this.page.goto(path);
    await this.page.waitForLoadState('networkidle');
    await this.waitForEventLoaded();
  }

  /**
   * Wait for event details to be loaded
   */
  async waitForEventLoaded(): Promise<void> {
    try {
      // Wait for loading spinner to disappear if present
      await this.loadingSpinner.waitFor({ state: 'hidden', timeout: 5000 });
    } catch {
      // Loading spinner might not be present
    }

    try {
      // Wait for main event information to be visible
      await this.eventTitle.waitFor({ timeout: 10000 });
    } catch {
      throw new Error('Event details failed to load');
    }
  }

  /**
   * Get comprehensive event information
   * @returns Event information object
   */
  async getEventInfo(): Promise<EventInfo> {
    await this.waitForEventLoaded();
    
    const name = await this.eventTitle.textContent() || '';
    const date = await this.eventDate.textContent() || '';
    const location = await this.eventLocation.textContent() || '';
    const venueName = await this.eventVenue.textContent() || '';
    
    // Extract event ID from URL
    const url = this.page.url();
    const idMatch = url.match(/\/events\/([^\/\?]+)/);
    const id = idMatch ? idMatch[1] : '';
    
    // Get ticket configurations
    const ticketConfigurations = await this.getTicketConfigurations();
    
    return {
      id: id.trim(),
      name: name.trim(),
      date: date.trim(),
      location: location.trim(),
      venueName: venueName.trim(),
      ticketConfigurations
    };
  }

  /**
   * Get all available ticket configurations
   * @returns Array of ticket configurations
   */
  async getTicketConfigurations(): Promise<TicketConfig[]> {
    await this.waitForEventLoaded();
    
    const ticketCards = await this.ticketTypeCards.all();
    const configurations: TicketConfig[] = [];
    
    for (const card of ticketCards) {
      try {
        const typeText = await card.locator('.ticket-type-name, .type, h3, h4').first().textContent() || '';
        const priceText = await card.locator('.price, .ticket-price, .cost').first().textContent() || '';
        const availabilityText = await card.locator('.availability, .available, .stock').first().textContent() || '';
        
        // Parse ticket type
        let type: 'VIP' | 'GENERAL' | 'EARLY_BIRD' = 'GENERAL';
        if (typeText.toUpperCase().includes('VIP')) {
          type = 'VIP';
        } else if (typeText.toUpperCase().includes('EARLY') || typeText.toUpperCase().includes('TEMPRANO')) {
          type = 'EARLY_BIRD';
        }
        
        // Parse price (extract numbers)
        const priceMatch = priceText.match(/[\d,]+\.?\d*/);
        const price = priceMatch ? parseFloat(priceMatch[0].replace(',', '')) : 0;
        
        // Parse quantity (extract numbers)
        const quantityMatch = availabilityText.match(/\d+/);
        const quantity = quantityMatch ? parseInt(quantityMatch[0]) : 0;
        
        configurations.push({
          type,
          price,
          currency: 'USD', // Default currency
          quantity
        });
      } catch (error) {
        // Skip this ticket card if parsing fails
        console.warn('Failed to parse ticket configuration:', error);
      }
    }
    
    return configurations;
  }

  /**
   * Select tickets of a specific type and quantity
   * @param ticketType - Type of ticket (VIP, GENERAL, EARLY_BIRD)
   * @param quantity - Number of tickets to select
   */
  async selectTickets(ticketType: string, quantity: number): Promise<void> {
    await this.waitForEventLoaded();
    
    // Find the ticket card for the specified type
    const ticketCard = this.ticketTypeCards.filter({ hasText: ticketType }).first();
    
    if (await ticketCard.count() === 0) {
      throw new Error(`Ticket type "${ticketType}" not found`);
    }
    
    // Find quantity selector within this ticket card
    const quantityInput = ticketCard.locator('input[type="number"], .quantity-selector, .qty-input').first();
    
    if (await quantityInput.count() > 0) {
      // Clear and set the quantity
      await quantityInput.clear();
      await quantityInput.fill(quantity.toString());
    } else {
      // Look for increment/decrement buttons
      const incrementButton = ticketCard.locator('button:has-text("+"), .increment, .plus').first();
      const decrementButton = ticketCard.locator('button:has-text("-"), .decrement, .minus').first();
      
      if (await incrementButton.count() > 0) {
        // Reset to 0 first if decrement button exists
        if (await decrementButton.count() > 0) {
          // Click decrement multiple times to reset (assuming max 10 clicks)
          for (let i = 0; i < 10; i++) {
            await decrementButton.click();
          }
        }
        
        // Click increment to reach desired quantity
        for (let i = 0; i < quantity; i++) {
          await incrementButton.click();
        }
      } else {
        throw new Error(`Cannot set quantity for ticket type "${ticketType}"`);
      }
    }
  }

  /**
   * Get availability for a specific ticket type
   * @param ticketType - Type of ticket to check availability for
   * @returns Number of available tickets
   */
  async getAvailability(ticketType: string): Promise<number> {
    await this.waitForEventLoaded();
    
    const ticketCard = this.ticketTypeCards.filter({ hasText: ticketType }).first();
    
    if (await ticketCard.count() === 0) {
      throw new Error(`Ticket type "${ticketType}" not found`);
    }
    
    const availabilityText = await ticketCard.locator('.availability, .available, .stock').first().textContent() || '';
    
    // Extract number from availability text
    const match = availabilityText.match(/\d+/);
    return match ? parseInt(match[0]) : 0;
  }

  /**
   * Get price for a specific ticket type
   * @param ticketType - Type of ticket to get price for
   * @returns Price of the ticket
   */
  async getTicketPrice(ticketType: string): Promise<number> {
    await this.waitForEventLoaded();
    
    const ticketCard = this.ticketTypeCards.filter({ hasText: ticketType }).first();
    
    if (await ticketCard.count() === 0) {
      throw new Error(`Ticket type "${ticketType}" not found`);
    }
    
    const priceText = await ticketCard.locator('.price, .ticket-price, .cost').first().textContent() || '';
    
    // Extract number from price text
    const match = priceText.match(/[\d,]+\.?\d*/);
    return match ? parseFloat(match[0].replace(',', '')) : 0;
  }

  /**
   * Click the buy/checkout button
   */
  async clickBuyButton(): Promise<void> {
    await this.buyButton.click();
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click add to cart button
   */
  async clickAddToCartButton(): Promise<void> {
    await this.addToCartButton.click();
    
    // Wait for any loading or confirmation
    await this.page.waitForTimeout(1000);
  }

  /**
   * Get the current total price displayed
   * @returns Total price
   */
  async getTotalPrice(): Promise<number> {
    try {
      const totalText = await this.totalDisplay.textContent() || '';
      const match = totalText.match(/[\d,]+\.?\d*/);
      return match ? parseFloat(match[0].replace(',', '')) : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Check if a specific ticket type is available
   * @param ticketType - Type of ticket to check
   * @returns True if tickets are available
   */
  async isTicketTypeAvailable(ticketType: string): Promise<boolean> {
    const availability = await this.getAvailability(ticketType);
    return availability > 0;
  }

  /**
   * Get all available ticket types
   * @returns Array of available ticket type names
   */
  async getAvailableTicketTypes(): Promise<string[]> {
    await this.waitForEventLoaded();
    
    const ticketCards = await this.ticketTypeCards.all();
    const types: string[] = [];
    
    for (const card of ticketCards) {
      try {
        const typeText = await card.locator('.ticket-type-name, .type, h3, h4').first().textContent() || '';
        const availability = await card.locator('.availability, .available, .stock').first().textContent() || '';
        
        // Check if tickets are available
        const availabilityMatch = availability.match(/\d+/);
        const availableCount = availabilityMatch ? parseInt(availabilityMatch[0]) : 0;
        
        if (availableCount > 0 && typeText.trim()) {
          types.push(typeText.trim());
        }
      } catch (error) {
        // Skip this card if parsing fails
        console.warn('Failed to parse ticket type:', error);
      }
    }
    
    return types;
  }

  /**
   * Check if the event detail page is properly loaded
   * @returns True if page is loaded with event details
   */
  async isPageLoaded(): Promise<boolean> {
    try {
      await this.waitForEventLoaded();
      
      // Check if essential elements are present
      const hasTitle = await this.eventTitle.count() > 0;
      const hasTickets = await this.ticketTypeCards.count() > 0;
      
      return hasTitle && hasTickets;
    } catch {
      return false;
    }
  }

  /**
   * Go back to the previous page
   */
  async goBack(): Promise<void> {
    if (await this.backButton.count() > 0) {
      await this.backButton.click();
    } else {
      await this.page.goBack();
    }
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Get any error message displayed on the page
   * @returns Error message text or empty string
   */
  async getErrorMessage(): Promise<string> {
    try {
      await this.errorMessage.waitFor({ timeout: 3000 });
      return await this.errorMessage.textContent() || '';
    } catch {
      return '';
    }
  }

  /**
   * Check if the event is sold out
   * @returns True if all ticket types are sold out
   */
  async isSoldOut(): Promise<boolean> {
    const availableTypes = await this.getAvailableTicketTypes();
    return availableTypes.length === 0;
  }
}