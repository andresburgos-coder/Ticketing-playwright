import { Page, Locator } from '@playwright/test';

/**
 * Page Object Model for the Event List page
 * Handles all interactions with the event listing and navigation
 */
export class EventListPage {
  readonly page: Page;
  
  // Locators
  readonly eventCards: Locator;
  readonly searchInput: Locator;
  readonly filterButtons: Locator;
  readonly loadingSpinner: Locator;
  readonly eventTitles: Locator;
  readonly eventDates: Locator;
  readonly eventLocations: Locator;
  readonly eventPrices: Locator;
  readonly noEventsMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    
    // Initialize locators based on common event list patterns
    this.eventCards = page.locator('.event-card, .card, [data-testid="event-card"], .event-item');
    this.searchInput = page.locator('input[type="search"], input[placeholder*="buscar"], input[placeholder*="search"], input[name="search"]');
    this.filterButtons = page.locator('.filter-button, .btn-filter, [data-testid="filter"], .category-filter');
    this.loadingSpinner = page.locator('.loading, .spinner, [data-testid="loading"], .loader');
    this.eventTitles = page.locator('.event-title, .card-title, [data-testid="event-title"], h3, h4');
    this.eventDates = page.locator('.event-date, .date, [data-testid="event-date"], .event-time');
    this.eventLocations = page.locator('.event-location, .location, [data-testid="event-location"], .venue');
    this.eventPrices = page.locator('.event-price, .price, [data-testid="event-price"], .price-from');
    this.noEventsMessage = page.locator('.no-events, .empty-state, [data-testid="no-events"], .no-results');
  }

  /**
   * Navigate to the event list page (main page)
   */
  async goto(): Promise<void> {
    await this.page.goto('/');
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Wait for events to be loaded on the page
   */
  async waitForEventsLoaded(): Promise<void> {
    try {
      // Wait for either events to appear or no events message
      await Promise.race([
        this.eventCards.first().waitFor({ timeout: 10000 }),
        this.noEventsMessage.waitFor({ timeout: 10000 })
      ]);
      
      // Wait for loading spinner to disappear if present
      try {
        await this.loadingSpinner.waitFor({ state: 'hidden', timeout: 5000 });
      } catch {
        // Loading spinner might not be present, continue
      }
    } catch {
      // If neither events nor no-events message appear, continue
      // This might happen if the page structure is different
    }
  }

  /**
   * Get the total number of events displayed
   * @returns Number of event cards visible
   */
  async getEventCount(): Promise<number> {
    await this.waitForEventsLoaded();
    return await this.eventCards.count();
  }

  /**
   * Click on a specific event by name
   * @param eventName - Name of the event to click
   */
  async clickEvent(eventName: string): Promise<void> {
    // Try to find the event by title text
    const eventCard = this.eventCards.filter({ hasText: eventName }).first();
    
    // If not found by hasText, try to find by exact title match
    if (await eventCard.count() === 0) {
      const titleLocator = this.eventTitles.filter({ hasText: eventName }).first();
      if (await titleLocator.count() > 0) {
        // Click on the parent card of the title
        await titleLocator.locator('..').click();
      } else {
        throw new Error(`Event with name "${eventName}" not found`);
      }
    } else {
      await eventCard.click();
    }
    
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click on the first available event
   */
  async clickFirstEvent(): Promise<void> {
    await this.waitForEventsLoaded();
    const firstEvent = this.eventCards.first();
    await firstEvent.click();
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Search for events using the search input
   * @param query - Search query string
   */
  async searchEvents(query: string): Promise<void> {
    await this.searchInput.fill(query);
    
    // Try to trigger search by pressing Enter or looking for search button
    await Promise.race([
      this.searchInput.press('Enter'),
      this.page.locator('button[type="submit"], .search-button, [data-testid="search-button"]').click().catch(() => {})
    ]);
    
    await this.waitForEventsLoaded();
  }

  /**
   * Get all event names currently displayed
   * @returns Array of event names
   */
  async getEventNames(): Promise<string[]> {
    await this.waitForEventsLoaded();
    const titles = await this.eventTitles.allTextContents();
    return titles.filter(title => title.trim().length > 0);
  }

  /**
   * Get event information for a specific event by index
   * @param index - Index of the event (0-based)
   * @returns Event information object
   */
  async getEventInfo(index: number): Promise<{
    name: string;
    date: string;
    location: string;
    price: string;
  }> {
    await this.waitForEventsLoaded();
    
    const eventCard = this.eventCards.nth(index);
    
    // Extract information from the event card
    const name = await eventCard.locator('.event-title, .card-title, h3, h4').first().textContent() || '';
    const date = await eventCard.locator('.event-date, .date, .event-time').first().textContent() || '';
    const location = await eventCard.locator('.event-location, .location, .venue').first().textContent() || '';
    const price = await eventCard.locator('.event-price, .price, .price-from').first().textContent() || '';
    
    return {
      name: name.trim(),
      date: date.trim(),
      location: location.trim(),
      price: price.trim()
    };
  }

  /**
   * Check if events are currently displayed
   * @returns True if events are visible, false otherwise
   */
  async hasEvents(): Promise<boolean> {
    await this.waitForEventsLoaded();
    return await this.eventCards.count() > 0;
  }

  /**
   * Check if no events message is displayed
   * @returns True if no events message is visible
   */
  async hasNoEventsMessage(): Promise<boolean> {
    try {
      await this.noEventsMessage.waitFor({ timeout: 3000 });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Apply a filter by clicking on filter button
   * @param filterName - Name or text of the filter to apply
   */
  async applyFilter(filterName: string): Promise<void> {
    const filterButton = this.filterButtons.filter({ hasText: filterName }).first();
    await filterButton.click();
    await this.waitForEventsLoaded();
  }

  /**
   * Clear search input
   */
  async clearSearch(): Promise<void> {
    await this.searchInput.clear();
    await this.searchInput.press('Enter');
    await this.waitForEventsLoaded();
  }

  /**
   * Check if the event list page is properly loaded
   * @returns True if page is loaded with expected elements
   */
  async isPageLoaded(): Promise<boolean> {
    try {
      // Check if we're on the main page and basic elements are present
      await this.page.waitForLoadState('networkidle');
      
      // Wait for either events or no events message to appear
      await Promise.race([
        this.eventCards.first().waitFor({ timeout: 5000 }),
        this.noEventsMessage.waitFor({ timeout: 5000 }),
        this.searchInput.waitFor({ timeout: 5000 }) // At least search should be present
      ]);
      
      return true;
    } catch {
      return false;
    }
  }
}