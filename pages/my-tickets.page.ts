import { Page, Locator } from '@playwright/test';

/**
 * Ticket details interface
 */
export interface TicketDetails {
  code: string;
  eventName: string;
  eventDate: string;
  ticketType: string;
  price: number;
  purchaseDate: string;
  status?: 'PAID' | 'USED';
  qrCode?: string;
}

/**
 * Ticket filter options
 */
export interface TicketFilter {
  status?: 'all' | 'upcoming' | 'past' | 'used';
  eventName?: string;
  dateRange?: {
    from: string;
    to: string;
  };
}

/**
 * Page Object Model for the My Tickets page
 * Handles all interactions with user's purchased tickets display and management
 */
export class MyTicketsPage {
  readonly page: Page;
  
  // Locators
  readonly ticketList: Locator;
  readonly ticketCards: Locator;
  readonly emptyState: Locator;
  readonly loadingSpinner: Locator;
  readonly errorMessage: Locator;
  readonly pageTitle: Locator;
  readonly filterButtons: Locator;
  readonly searchInput: Locator;
  readonly sortDropdown: Locator;
  readonly refreshButton: Locator;
  readonly downloadAllButton: Locator;
  readonly ticketCount: Locator;
  readonly noTicketsMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    
    // Initialize locators based on common my tickets page patterns
    this.ticketList = page.locator('.ticket-list, .tickets-container, .my-tickets-list, [data-testid="ticket-list"]');
    this.ticketCards = page.locator('.ticket-card, .ticket-item, .user-ticket, [data-testid="ticket-card"]');
    this.emptyState = page.locator('.empty-state, .no-tickets, .empty-tickets, [data-testid="empty-state"]');
    this.noTicketsMessage = page.locator('.no-tickets-message, .empty-message, [data-testid="no-tickets-message"]');
    
    // Page elements
    this.pageTitle = page.locator('h1, h2, .page-title, [data-testid="page-title"]');
    this.loadingSpinner = page.locator('.loading, .spinner, [data-testid="loading"], .loader');
    this.errorMessage = page.locator('.error, .alert-danger, [data-testid="error-message"], .error-message');
    
    // Filter and search elements
    this.filterButtons = page.locator('.filter-button, .ticket-filter, [data-testid="filter-button"]');
    this.searchInput = page.locator('input[placeholder*="buscar"], input[placeholder*="search"], [data-testid="search-input"]');
    this.sortDropdown = page.locator('select[name="sort"], .sort-dropdown, [data-testid="sort-dropdown"]');
    
    // Action buttons
    this.refreshButton = page.locator('button:has-text("Actualizar"), button:has-text("Refresh"), [data-testid="refresh-button"]');
    this.downloadAllButton = page.locator('button:has-text("Descargar Todo"), button:has-text("Download All"), [data-testid="download-all"]');
    this.ticketCount = page.locator('.ticket-count, .total-tickets, [data-testid="ticket-count"]');
  }

  /**
   * Navigate to the My Tickets page
   */
  async goto(): Promise<void> {
    await this.page.goto('/my-tickets');
    await this.page.waitForLoadState('networkidle');
    await this.waitForTicketsLoaded();
  }

  /**
   * Wait for tickets page to be fully loaded
   */
  async waitForTicketsLoaded(): Promise<void> {
    try {
      // Wait for loading spinner to disappear if present
      await this.loadingSpinner.waitFor({ state: 'hidden', timeout: 5000 });
    } catch {
      // Loading spinner might not be present
    }

    try {
      // Wait for either tickets to load or empty state to show
      await Promise.race([
        this.ticketCards.first().waitFor({ timeout: 10000 }),
        this.emptyState.waitFor({ timeout: 10000 }),
        this.noTicketsMessage.waitFor({ timeout: 10000 })
      ]);
    } catch {
      // Page might be loaded but with no specific indicators
    }
  }

  /**
   * Get the total number of tickets displayed
   * @returns Number of tickets
   */
  async getTicketCount(): Promise<number> {
    await this.waitForTicketsLoaded();
    return await this.ticketCards.count();
  }

  /**
   * Check if user has any tickets
   * @returns True if tickets are present
   */
  async hasTickets(): Promise<boolean> {
    await this.waitForTicketsLoaded();
    
    const ticketCount = await this.getTicketCount();
    const hasEmptyState = await this.emptyState.count() > 0;
    
    return ticketCount > 0 && !hasEmptyState;
  }

  /**
   * Get details for a specific ticket by code
   * @param ticketCode - Ticket code to search for
   * @returns Ticket details or null if not found
   */
  async getTicketDetails(ticketCode: string): Promise<TicketDetails | null> {
    await this.waitForTicketsLoaded();
    
    const ticketElements = await this.ticketCards.all();
    
    for (const ticket of ticketElements) {
      try {
        const codeText = await ticket.locator('.ticket-code, .code, .ticket-number').first().textContent() || '';
        
        if (codeText.trim() === ticketCode) {
          const eventNameText = await ticket.locator('.event-name, .event-title, h3, h4').first().textContent() || '';
          const eventDateText = await ticket.locator('.event-date, .date, .event-time').first().textContent() || '';
          const ticketTypeText = await ticket.locator('.ticket-type, .type, .category').first().textContent() || '';
          const priceText = await ticket.locator('.price, .ticket-price, .cost').first().textContent() || '';
          const purchaseDateText = await ticket.locator('.purchase-date, .bought-date, .order-date').first().textContent() || '';
          const statusText = await ticket.locator('.status, .ticket-status').first().textContent() || '';
          
          // Parse price
          const priceMatch = priceText.match(/[\d,]+\.?\d*/);
          const price = priceMatch ? parseFloat(priceMatch[0].replace(',', '')) : 0;
          
          // Determine status
          let status: 'PAID' | 'USED' = 'PAID';
          if (statusText.toLowerCase().includes('usado') || statusText.toLowerCase().includes('used')) {
            status = 'USED';
          }
          
          // Get QR code if available
          const qrElement = await ticket.locator('.qr-code, .qr, img[alt*="QR"]').first();
          let qrCode = '';
          if (await qrElement.count() > 0) {
            const src = await qrElement.getAttribute('src');
            const dataToken = await qrElement.getAttribute('data-token');
            qrCode = dataToken || src || '';
          }
          
          return {
            code: codeText.trim(),
            eventName: eventNameText.trim(),
            eventDate: eventDateText.trim(),
            ticketType: ticketTypeText.trim(),
            price,
            purchaseDate: purchaseDateText.trim(),
            status,
            qrCode
          };
        }
      } catch (error) {
        console.warn('Failed to parse ticket details:', error);
      }
    }
    
    return null;
  }

  /**
   * Get all ticket details from the page
   * @returns Array of all ticket details
   */
  async getAllTicketDetails(): Promise<TicketDetails[]> {
    await this.waitForTicketsLoaded();
    
    const ticketElements = await this.ticketCards.all();
    const tickets: TicketDetails[] = [];
    
    for (const ticket of ticketElements) {
      try {
        const codeText = await ticket.locator('.ticket-code, .code, .ticket-number').first().textContent() || '';
        const eventNameText = await ticket.locator('.event-name, .event-title, h3, h4').first().textContent() || '';
        const eventDateText = await ticket.locator('.event-date, .date, .event-time').first().textContent() || '';
        const ticketTypeText = await ticket.locator('.ticket-type, .type, .category').first().textContent() || '';
        const priceText = await ticket.locator('.price, .ticket-price, .cost').first().textContent() || '';
        const purchaseDateText = await ticket.locator('.purchase-date, .bought-date, .order-date').first().textContent() || '';
        const statusText = await ticket.locator('.status, .ticket-status').first().textContent() || '';
        
        // Parse price
        const priceMatch = priceText.match(/[\d,]+\.?\d*/);
        const price = priceMatch ? parseFloat(priceMatch[0].replace(',', '')) : 0;
        
        // Determine status
        let status: 'PAID' | 'USED' = 'PAID';
        if (statusText.toLowerCase().includes('usado') || statusText.toLowerCase().includes('used')) {
          status = 'USED';
        }
        
        // Get QR code if available
        const qrElement = await ticket.locator('.qr-code, .qr, img[alt*="QR"]').first();
        let qrCode = '';
        if (await qrElement.count() > 0) {
          const src = await qrElement.getAttribute('src');
          const dataToken = await qrElement.getAttribute('data-token');
          qrCode = dataToken || src || '';
        }
        
        tickets.push({
          code: codeText.trim(),
          eventName: eventNameText.trim(),
          eventDate: eventDateText.trim(),
          ticketType: ticketTypeText.trim(),
          price,
          purchaseDate: purchaseDateText.trim(),
          status,
          qrCode
        });
      } catch (error) {
        console.warn('Failed to parse ticket details:', error);
      }
    }
    
    return tickets;
  }

  /**
   * Search for tickets by event name
   * @param eventName - Event name to search for
   */
  async searchTickets(eventName: string): Promise<void> {
    if (await this.searchInput.count() > 0) {
      await this.searchInput.clear();
      await this.searchInput.fill(eventName);
      await this.searchInput.press('Enter');
      
      // Wait for search results
      await this.page.waitForTimeout(1000);
      await this.waitForTicketsLoaded();
    }
  }

  /**
   * Filter tickets by status
   * @param status - Status to filter by
   */
  async filterByStatus(status: 'all' | 'upcoming' | 'past' | 'used'): Promise<void> {
    const filterButton = this.filterButtons.filter({ hasText: status }).first();
    
    if (await filterButton.count() > 0) {
      await filterButton.click();
      
      // Wait for filter to apply
      await this.page.waitForTimeout(1000);
      await this.waitForTicketsLoaded();
    }
  }

  /**
   * Sort tickets by specified criteria
   * @param sortBy - Sort criteria (date, event, price, etc.)
   */
  async sortTickets(sortBy: string): Promise<void> {
    if (await this.sortDropdown.count() > 0) {
      await this.sortDropdown.selectOption(sortBy);
      
      // Wait for sort to apply
      await this.page.waitForTimeout(1000);
      await this.waitForTicketsLoaded();
    }
  }

  /**
   * Click on a specific ticket to view details
   * @param ticketCode - Code of the ticket to click
   */
  async clickTicket(ticketCode: string): Promise<void> {
    const ticketCard = this.ticketCards.filter({ hasText: ticketCode }).first();
    
    if (await ticketCard.count() > 0) {
      await ticketCard.click();
      await this.page.waitForLoadState('networkidle');
    } else {
      throw new Error(`Ticket with code "${ticketCode}" not found`);
    }
  }

  /**
   * Download a specific ticket
   * @param ticketCode - Code of the ticket to download
   */
  async downloadTicket(ticketCode: string): Promise<void> {
    const ticketCard = this.ticketCards.filter({ hasText: ticketCode }).first();
    
    if (await ticketCard.count() > 0) {
      const downloadButton = ticketCard.locator('button:has-text("Descargar"), button:has-text("Download"), [data-testid="download"]').first();
      
      if (await downloadButton.count() > 0) {
        await downloadButton.click();
        // Wait for download to initiate
        await this.page.waitForTimeout(2000);
      } else {
        throw new Error(`Download button not found for ticket "${ticketCode}"`);
      }
    } else {
      throw new Error(`Ticket with code "${ticketCode}" not found`);
    }
  }

  /**
   * Download all tickets
   */
  async downloadAllTickets(): Promise<void> {
    if (await this.downloadAllButton.count() > 0) {
      await this.downloadAllButton.click();
      // Wait for download to initiate
      await this.page.waitForTimeout(3000);
    } else {
      throw new Error('Download all button not found');
    }
  }

  /**
   * Refresh the tickets list
   */
  async refreshTickets(): Promise<void> {
    if (await this.refreshButton.count() > 0) {
      await this.refreshButton.click();
    } else {
      await this.page.reload();
    }
    
    await this.page.waitForLoadState('networkidle');
    await this.waitForTicketsLoaded();
  }

  /**
   * Get the empty state message
   * @returns Empty state message text
   */
  async getEmptyStateMessage(): Promise<string> {
    try {
      if (await this.emptyState.count() > 0) {
        return await this.emptyState.textContent() || '';
      } else if (await this.noTicketsMessage.count() > 0) {
        return await this.noTicketsMessage.textContent() || '';
      }
      return '';
    } catch {
      return '';
    }
  }

  /**
   * Check if a specific ticket exists by code
   * @param ticketCode - Ticket code to search for
   * @returns True if ticket exists
   */
  async hasTicketCode(ticketCode: string): Promise<boolean> {
    const ticketDetails = await this.getTicketDetails(ticketCode);
    return ticketDetails !== null;
  }

  /**
   * Get tickets for a specific event
   * @param eventName - Event name to filter by
   * @returns Array of tickets for the event
   */
  async getTicketsForEvent(eventName: string): Promise<TicketDetails[]> {
    const allTickets = await this.getAllTicketDetails();
    return allTickets.filter(ticket => 
      ticket.eventName.toLowerCase().includes(eventName.toLowerCase())
    );
  }

  /**
   * Get total count display (if available)
   * @returns Total ticket count from UI
   */
  async getTotalTicketCountFromUI(): Promise<number> {
    try {
      const countText = await this.ticketCount.textContent() || '';
      const match = countText.match(/\d+/);
      return match ? parseInt(match[0]) : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Check if page shows no tickets state
   * @returns True if no tickets are displayed
   */
  async isEmptyState(): Promise<boolean> {
    await this.waitForTicketsLoaded();
    
    const ticketCount = await this.getTicketCount();
    const hasEmptyState = await this.emptyState.count() > 0;
    const hasNoTicketsMessage = await this.noTicketsMessage.count() > 0;
    
    return ticketCount === 0 || hasEmptyState || hasNoTicketsMessage;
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
   * Check if My Tickets page is properly loaded
   * @returns True if page is loaded
   */
  async isPageLoaded(): Promise<boolean> {
    try {
      await this.waitForTicketsLoaded();
      
      const hasTitle = await this.pageTitle.count() > 0;
      const hasTicketList = await this.ticketList.count() > 0;
      const hasEmptyState = await this.emptyState.count() > 0;
      
      return hasTitle && (hasTicketList || hasEmptyState);
    } catch {
      return false;
    }
  }

  /**
   * Wait for specific number of tickets to be loaded
   * @param expectedCount - Expected number of tickets
   * @param timeout - Maximum time to wait in milliseconds
   */
  async waitForTicketCount(expectedCount: number, timeout: number = 10000): Promise<void> {
    try {
      await this.page.waitForFunction(
        (count) => {
          const tickets = document.querySelectorAll('.ticket-card, .ticket-item, .user-ticket, [data-testid="ticket-card"]');
          return tickets.length >= count;
        },
        expectedCount,
        { timeout }
      );
    } catch {
      throw new Error(`Expected ${expectedCount} tickets were not loaded within ${timeout}ms`);
    }
  }

  /**
   * Get tickets by status
   * @param status - Status to filter by
   * @returns Array of tickets with the specified status
   */
  async getTicketsByStatus(status: 'PAID' | 'USED'): Promise<TicketDetails[]> {
    const allTickets = await this.getAllTicketDetails();
    return allTickets.filter(ticket => ticket.status === status);
  }

  /**
   * Verify that a recently purchased ticket appears in the list
   * @param eventName - Event name of the purchased ticket
   * @param ticketType - Type of the purchased ticket
   * @param quantity - Number of tickets purchased
   * @returns True if all purchased tickets are found
   */
  async verifyRecentPurchase(eventName: string, ticketType: string, quantity: number): Promise<boolean> {
    await this.refreshTickets();
    
    const eventTickets = await this.getTicketsForEvent(eventName);
    const matchingTickets = eventTickets.filter(ticket => 
      ticket.ticketType.toLowerCase().includes(ticketType.toLowerCase()) &&
      ticket.status === 'PAID'
    );
    
    return matchingTickets.length >= quantity;
  }
}