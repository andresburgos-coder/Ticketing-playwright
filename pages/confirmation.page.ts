import { Page, Locator } from '@playwright/test';

/**
 * Ticket information interface
 */
export interface TicketInfo {
  id: string;
  code: string;
  eventName: string;
  ticketType: string;
  price: number;
  qrToken: string;
  status: 'PAID' | 'USED';
}

/**
 * Order summary interface
 */
export interface OrderSummary {
  eventName: string;
  ticketCount: number;
  totalAmount: number;
  purchaseDate: string;
  orderNumber?: string;
}

/**
 * Page Object Model for the Confirmation page
 * Handles all interactions with purchase confirmation, tickets display, and QR codes
 */
export class ConfirmationPage {
  readonly page: Page;
  
  // Locators
  readonly confirmationMessage: Locator;
  readonly ticketCards: Locator;
  readonly qrCodes: Locator;
  readonly orderSummary: Locator;
  readonly downloadButton: Locator;
  readonly printButton: Locator;
  readonly backToEventsButton: Locator;
  readonly myTicketsButton: Locator;
  readonly orderNumber: Locator;
  readonly purchaseDate: Locator;
  readonly totalAmount: Locator;
  readonly eventDetails: Locator;
  readonly ticketDetails: Locator;
  readonly loadingSpinner: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    
    // Initialize locators based on common confirmation page patterns
    this.confirmationMessage = page.locator('.confirmation-message, .success-message, .purchase-success, [data-testid="confirmation-message"]');
    this.ticketCards = page.locator('.ticket-card, .ticket, .ticket-item, [data-testid="ticket-card"]');
    this.qrCodes = page.locator('.qr-code, .qr, .ticket-qr, [data-testid="qr-code"]');
    this.orderSummary = page.locator('.order-summary, .purchase-summary, .confirmation-summary, [data-testid="order-summary"]');
    
    // Action buttons
    this.downloadButton = page.locator('button:has-text("Descargar"), button:has-text("Download"), [data-testid="download-button"]');
    this.printButton = page.locator('button:has-text("Imprimir"), button:has-text("Print"), [data-testid="print-button"]');
    this.backToEventsButton = page.locator('button:has-text("Ver Eventos"), button:has-text("Back to Events"), [data-testid="back-to-events"]');
    this.myTicketsButton = page.locator('button:has-text("Mis Tickets"), button:has-text("My Tickets"), [data-testid="my-tickets"]');
    
    // Order details
    this.orderNumber = page.locator('.order-number, .confirmation-number, .purchase-id, [data-testid="order-number"]');
    this.purchaseDate = page.locator('.purchase-date, .order-date, .confirmation-date, [data-testid="purchase-date"]');
    this.totalAmount = page.locator('.total-amount, .total-paid, .final-total, [data-testid="total-amount"]');
    this.eventDetails = page.locator('.event-details, .event-info, [data-testid="event-details"]');
    this.ticketDetails = page.locator('.ticket-details, .ticket-info, [data-testid="ticket-details"]');
    
    // Status indicators
    this.loadingSpinner = page.locator('.loading, .spinner, [data-testid="loading"], .loader');
    this.errorMessage = page.locator('.error, .alert-danger, [data-testid="error-message"], .error-message');
  }

  /**
   * Navigate to confirmation page (usually happens after successful payment)
   * @param orderId - Optional order ID to navigate to specific confirmation
   */
  async goto(orderId?: string): Promise<void> {
    const url = orderId ? `/confirmation/${orderId}` : '/confirmation';
    await this.page.goto(url);
    await this.page.waitForLoadState('networkidle');
    await this.waitForConfirmationLoaded();
  }

  /**
   * Wait for confirmation page to be fully loaded
   */
  async waitForConfirmationLoaded(): Promise<void> {
    try {
      // Wait for loading spinner to disappear if present
      await this.loadingSpinner.waitFor({ state: 'hidden', timeout: 5000 });
    } catch {
      // Loading spinner might not be present
    }

    try {
      // Wait for confirmation message or tickets to be visible
      await Promise.race([
        this.confirmationMessage.waitFor({ timeout: 10000 }),
        this.ticketCards.first().waitFor({ timeout: 10000 })
      ]);
    } catch {
      throw new Error('Confirmation page failed to load');
    }
  }

  /**
   * Check if confirmation is properly displayed
   * @returns True if confirmation message and tickets are visible
   */
  async isConfirmationDisplayed(): Promise<boolean> {
    try {
      await this.waitForConfirmationLoaded();
      
      const hasConfirmationMessage = await this.confirmationMessage.count() > 0;
      const hasTickets = await this.ticketCards.count() > 0;
      
      return hasConfirmationMessage && hasTickets;
    } catch {
      return false;
    }
  }

  /**
   * Get all ticket information from the confirmation page
   * @returns Array of ticket information
   */
  async getTickets(): Promise<TicketInfo[]> {
    await this.waitForConfirmationLoaded();
    
    const ticketElements = await this.ticketCards.all();
    const tickets: TicketInfo[] = [];
    
    for (let i = 0; i < ticketElements.length; i++) {
      const ticket = ticketElements[i];
      
      try {
        const codeText = await ticket.locator('.ticket-code, .code, .ticket-number').first().textContent() || '';
        const eventNameText = await ticket.locator('.event-name, .event-title, h3, h4').first().textContent() || '';
        const ticketTypeText = await ticket.locator('.ticket-type, .type, .category').first().textContent() || '';
        const priceText = await ticket.locator('.price, .ticket-price, .cost').first().textContent() || '';
        const qrTokenElement = await ticket.locator('.qr-code, .qr, img[alt*="QR"]').first();
        
        // Parse price
        const priceMatch = priceText.match(/[\d,]+\.?\d*/);
        const price = priceMatch ? parseFloat(priceMatch[0].replace(',', '')) : 0;
        
        // Get QR token from src attribute or data attribute
        let qrToken = '';
        if (await qrTokenElement.count() > 0) {
          const src = await qrTokenElement.getAttribute('src');
          const dataToken = await qrTokenElement.getAttribute('data-token');
          qrToken = dataToken || src || '';
        }
        
        // Extract ticket ID from data attributes or generate from index
        const ticketIdAttr = await ticket.getAttribute('data-ticket-id');
        const id = ticketIdAttr || `ticket-${i + 1}`;
        
        tickets.push({
          id,
          code: codeText.trim(),
          eventName: eventNameText.trim(),
          ticketType: ticketTypeText.trim(),
          price,
          qrToken,
          status: 'PAID'
        });
      } catch (error) {
        console.warn('Failed to parse ticket information:', error);
      }
    }
    
    return tickets;
  }

  /**
   * Get the number of QR codes displayed
   * @returns Number of QR codes found
   */
  async getQRCodeCount(): Promise<number> {
    await this.waitForConfirmationLoaded();
    return await this.qrCodes.count();
  }

  /**
   * Get the total order amount from confirmation
   * @returns Total amount paid
   */
  async getOrderTotal(): Promise<number> {
    try {
      const totalText = await this.totalAmount.textContent() || '';
      const match = totalText.match(/[\d,]+\.?\d*/);
      return match ? parseFloat(match[0].replace(',', '')) : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Get order summary information
   * @returns Order summary details
   */
  async getOrderSummary(): Promise<OrderSummary> {
    await this.waitForConfirmationLoaded();
    
    try {
      const eventNameText = await this.eventDetails.locator('.event-name, .event-title, h2, h3').first().textContent() || '';
      const ticketCountText = await this.ticketDetails.locator('.ticket-count, .quantity, .total-tickets').first().textContent() || '';
      const totalAmountValue = await this.getOrderTotal();
      const purchaseDateText = await this.purchaseDate.textContent() || '';
      const orderNumberText = await this.orderNumber.textContent() || '';
      
      // Parse ticket count
      const ticketCountMatch = ticketCountText.match(/\d+/);
      const ticketCount = ticketCountMatch ? parseInt(ticketCountMatch[0]) : 0;
      
      return {
        eventName: eventNameText.trim(),
        ticketCount,
        totalAmount: totalAmountValue,
        purchaseDate: purchaseDateText.trim(),
        orderNumber: orderNumberText.trim()
      };
    } catch (error) {
      console.warn('Failed to parse order summary:', error);
      return {
        eventName: '',
        ticketCount: 0,
        totalAmount: 0,
        purchaseDate: '',
        orderNumber: ''
      };
    }
  }

  /**
   * Get confirmation message text
   * @returns Confirmation message
   */
  async getConfirmationMessage(): Promise<string> {
    try {
      return await this.confirmationMessage.textContent() || '';
    } catch {
      return '';
    }
  }

  /**
   * Get order number/confirmation number
   * @returns Order number
   */
  async getOrderNumber(): Promise<string> {
    try {
      const orderText = await this.orderNumber.textContent() || '';
      // Extract just the number part if there's additional text
      const match = orderText.match(/[A-Z0-9-]+/);
      return match ? match[0] : orderText.trim();
    } catch {
      return '';
    }
  }

  /**
   * Click download button to download tickets
   */
  async clickDownload(): Promise<void> {
    if (await this.downloadButton.count() > 0) {
      await this.downloadButton.click();
      // Wait for download to initiate
      await this.page.waitForTimeout(2000);
    } else {
      throw new Error('Download button not found');
    }
  }

  /**
   * Click print button to print tickets
   */
  async clickPrint(): Promise<void> {
    if (await this.printButton.count() > 0) {
      await this.printButton.click();
      // Wait for print dialog
      await this.page.waitForTimeout(1000);
    } else {
      throw new Error('Print button not found');
    }
  }

  /**
   * Navigate back to events list
   */
  async goBackToEvents(): Promise<void> {
    if (await this.backToEventsButton.count() > 0) {
      await this.backToEventsButton.click();
    } else {
      await this.page.goto('/events');
    }
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Navigate to My Tickets page
   */
  async goToMyTickets(): Promise<void> {
    if (await this.myTicketsButton.count() > 0) {
      await this.myTicketsButton.click();
    } else {
      await this.page.goto('/my-tickets');
    }
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Verify that all tickets have QR codes
   * @returns True if every ticket has a QR code
   */
  async verifyAllTicketsHaveQRCodes(): Promise<boolean> {
    const tickets = await this.getTickets();
    const qrCodeCount = await this.getQRCodeCount();
    
    return tickets.length > 0 && tickets.length === qrCodeCount;
  }

  /**
   * Check if specific ticket code exists in the confirmation
   * @param ticketCode - Ticket code to search for
   * @returns True if ticket code is found
   */
  async hasTicketCode(ticketCode: string): Promise<boolean> {
    const tickets = await this.getTickets();
    return tickets.some(ticket => ticket.code === ticketCode);
  }

  /**
   * Get ticket by code
   * @param ticketCode - Ticket code to find
   * @returns Ticket information or null if not found
   */
  async getTicketByCode(ticketCode: string): Promise<TicketInfo | null> {
    const tickets = await this.getTickets();
    return tickets.find(ticket => ticket.code === ticketCode) || null;
  }

  /**
   * Check if page shows successful purchase confirmation
   * @returns True if purchase was successful
   */
  async isPurchaseSuccessful(): Promise<boolean> {
    try {
      const confirmationText = await this.getConfirmationMessage();
      const hasTickets = await this.ticketCards.count() > 0;
      const hasQRCodes = await this.getQRCodeCount() > 0;
      
      const successKeywords = ['éxito', 'exitosa', 'confirmada', 'success', 'confirmed', 'complete'];
      const hasSuccessMessage = successKeywords.some(keyword => 
        confirmationText.toLowerCase().includes(keyword)
      );
      
      return hasSuccessMessage && hasTickets && hasQRCodes;
    } catch {
      return false;
    }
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
   * Check if confirmation page is properly loaded
   * @returns True if page is loaded with confirmation details
   */
  async isPageLoaded(): Promise<boolean> {
    try {
      await this.waitForConfirmationLoaded();
      
      const hasConfirmation = await this.confirmationMessage.count() > 0;
      const hasOrderSummary = await this.orderSummary.count() > 0;
      
      return hasConfirmation || hasOrderSummary;
    } catch {
      return false;
    }
  }

  /**
   * Wait for tickets to be generated and displayed
   * @param expectedCount - Expected number of tickets
   * @param timeout - Maximum time to wait in milliseconds
   */
  async waitForTicketsGenerated(expectedCount: number, timeout: number = 10000): Promise<void> {
    try {
      await this.page.waitForFunction(
        (count) => {
          const tickets = document.querySelectorAll('.ticket-card, .ticket, .ticket-item, [data-testid="ticket-card"]');
          return tickets.length >= count;
        },
        expectedCount,
        { timeout }
      );
    } catch {
      throw new Error(`Expected ${expectedCount} tickets were not generated within ${timeout}ms`);
    }
  }

  /**
   * Verify ticket details match expected values
   * @param expectedEventName - Expected event name
   * @param expectedTicketCount - Expected number of tickets
   * @param expectedTotal - Expected total amount
   * @returns True if all details match
   */
  async verifyOrderDetails(expectedEventName: string, expectedTicketCount: number, expectedTotal: number): Promise<boolean> {
    const orderSummary = await this.getOrderSummary();
    const tickets = await this.getTickets();
    
    const eventNameMatches = orderSummary.eventName.includes(expectedEventName) || 
                           tickets.some(ticket => ticket.eventName.includes(expectedEventName));
    const ticketCountMatches = tickets.length === expectedTicketCount;
    const totalMatches = Math.abs(orderSummary.totalAmount - expectedTotal) < 0.01;
    
    return eventNameMatches && ticketCountMatches && totalMatches;
  }
}