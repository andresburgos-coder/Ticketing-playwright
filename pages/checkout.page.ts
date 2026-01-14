import { Page, Locator } from '@playwright/test';

/**
 * Cart item interface
 */
export interface CartItem {
  eventId: string;
  eventName: string;
  ticketType: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

/**
 * Payment data interface
 */
export interface PaymentData {
  cardNumber: string;
  expiryDate: string;
  cvv: string;
  cardholderName: string;
}

/**
 * Page Object Model for the Checkout page
 * Handles all interactions with cart summary, reservation timer, and payment processing
 */
export class CheckoutPage {
  readonly page: Page;
  
  // Locators
  readonly cartSummary: Locator;
  readonly subtotalDisplay: Locator;
  readonly serviceFeeDisplay: Locator;
  readonly processingFeeDisplay: Locator;
  readonly totalDisplay: Locator;
  readonly reservationTimer: Locator;
  readonly cardNumberInput: Locator;
  readonly expiryDateInput: Locator;
  readonly cvvInput: Locator;
  readonly cardholderNameInput: Locator;
  readonly payButton: Locator;
  readonly errorMessage: Locator;
  readonly loadingSpinner: Locator;
  readonly cartItems: Locator;
  readonly backButton: Locator;
  readonly paymentForm: Locator;

  constructor(page: Page) {
    this.page = page;
    
    // Initialize locators based on common checkout patterns
    this.cartSummary = page.locator('.cart-summary, .order-summary, .checkout-summary, [data-testid="cart-summary"]');
    this.subtotalDisplay = page.locator('.subtotal, .sub-total, [data-testid="subtotal"]');
    this.serviceFeeDisplay = page.locator('.service-fee, .fee, [data-testid="service-fee"]');
    this.processingFeeDisplay = page.locator('.processing-fee, .transaction-fee, [data-testid="processing-fee"]');
    this.totalDisplay = page.locator('.total, .grand-total, .final-total, [data-testid="total"]');
    this.reservationTimer = page.locator('.timer, .countdown, .reservation-timer, [data-testid="timer"]');
    
    // Payment form locators
    this.paymentForm = page.locator('.payment-form, .checkout-form, [data-testid="payment-form"]');
    this.cardNumberInput = page.locator('input[name="cardNumber"], input[placeholder*="card"], input[id*="card"], [data-testid="card-number"]');
    this.expiryDateInput = page.locator('input[name="expiryDate"], input[placeholder*="expiry"], input[placeholder*="MM/YY"], [data-testid="expiry-date"]');
    this.cvvInput = page.locator('input[name="cvv"], input[placeholder*="CVV"], input[placeholder*="CVC"], [data-testid="cvv"]');
    this.cardholderNameInput = page.locator('input[name="cardholderName"], input[placeholder*="name"], input[placeholder*="titular"], [data-testid="cardholder-name"]');
    
    this.payButton = page.locator('button:has-text("Pagar"), button:has-text("Pay"), button[type="submit"], [data-testid="pay-button"]');
    this.errorMessage = page.locator('.error, .alert-danger, [data-testid="error-message"], .error-message');
    this.loadingSpinner = page.locator('.loading, .spinner, [data-testid="loading"], .loader');
    this.cartItems = page.locator('.cart-item, .order-item, .checkout-item, [data-testid="cart-item"]');
    this.backButton = page.locator('button:has-text("Volver"), button:has-text("Back"), .back-button, [data-testid="back"]');
  }

  /**
   * Navigate to the checkout page
   */
  async goto(): Promise<void> {
    await this.page.goto('/checkout');
    await this.page.waitForLoadState('networkidle');
    await this.waitForCheckoutLoaded();
  }

  /**
   * Wait for checkout page to be fully loaded
   */
  async waitForCheckoutLoaded(): Promise<void> {
    try {
      // Wait for loading spinner to disappear if present
      await this.loadingSpinner.waitFor({ state: 'hidden', timeout: 5000 });
    } catch {
      // Loading spinner might not be present
    }

    try {
      // Wait for cart summary or payment form to be visible
      await Promise.race([
        this.cartSummary.waitFor({ timeout: 10000 }),
        this.paymentForm.waitFor({ timeout: 10000 })
      ]);
    } catch {
      throw new Error('Checkout page failed to load');
    }
  }

  /**
   * Get all cart items with their details
   * @returns Array of cart items
   */
  async getCartItems(): Promise<CartItem[]> {
    await this.waitForCheckoutLoaded();
    
    const itemElements = await this.cartItems.all();
    const items: CartItem[] = [];
    
    for (const item of itemElements) {
      try {
        const eventNameText = await item.locator('.event-name, .item-name, h3, h4').first().textContent() || '';
        const ticketTypeText = await item.locator('.ticket-type, .type, .category').first().textContent() || '';
        const quantityText = await item.locator('.quantity, .qty, .amount').first().textContent() || '';
        const priceText = await item.locator('.price, .unit-price, .cost').first().textContent() || '';
        const subtotalText = await item.locator('.subtotal, .item-total, .line-total').first().textContent() || '';
        
        // Parse quantity
        const quantityMatch = quantityText.match(/\d+/);
        const quantity = quantityMatch ? parseInt(quantityMatch[0]) : 1;
        
        // Parse unit price
        const priceMatch = priceText.match(/[\d,]+\.?\d*/);
        const unitPrice = priceMatch ? parseFloat(priceMatch[0].replace(',', '')) : 0;
        
        // Parse subtotal
        const subtotalMatch = subtotalText.match(/[\d,]+\.?\d*/);
        const subtotal = subtotalMatch ? parseFloat(subtotalMatch[0].replace(',', '')) : unitPrice * quantity;
        
        // Extract event ID from data attributes or URL patterns
        const eventIdAttr = await item.getAttribute('data-event-id');
        const eventId = eventIdAttr || 'unknown';
        
        items.push({
          eventId,
          eventName: eventNameText.trim(),
          ticketType: ticketTypeText.trim(),
          quantity,
          unitPrice,
          subtotal
        });
      } catch (error) {
        console.warn('Failed to parse cart item:', error);
      }
    }
    
    return items;
  }

  /**
   * Get the total amount to be paid
   * @returns Total amount
   */
  async getTotal(): Promise<number> {
    await this.waitForCheckoutLoaded();
    
    try {
      const totalText = await this.totalDisplay.textContent() || '';
      const match = totalText.match(/[\d,]+\.?\d*/);
      return match ? parseFloat(match[0].replace(',', '')) : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Get the subtotal amount (before fees)
   * @returns Subtotal amount
   */
  async getSubtotal(): Promise<number> {
    try {
      const subtotalText = await this.subtotalDisplay.textContent() || '';
      const match = subtotalText.match(/[\d,]+\.?\d*/);
      return match ? parseFloat(match[0].replace(',', '')) : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Get the service fee amount
   * @returns Service fee amount
   */
  async getServiceFee(): Promise<number> {
    try {
      const feeText = await this.serviceFeeDisplay.textContent() || '';
      const match = feeText.match(/[\d,]+\.?\d*/);
      return match ? parseFloat(match[0].replace(',', '')) : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Get the processing fee amount
   * @returns Processing fee amount
   */
  async getProcessingFee(): Promise<number> {
    try {
      const feeText = await this.processingFeeDisplay.textContent() || '';
      const match = feeText.match(/[\d,]+\.?\d*/);
      return match ? parseFloat(match[0].replace(',', '')) : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Get remaining time on reservation timer in minutes
   * @returns Minutes remaining on reservation
   */
  async getReservationTimeRemaining(): Promise<number> {
    try {
      const timerText = await this.reservationTimer.textContent() || '';
      
      // Look for MM:SS format
      const timeMatch = timerText.match(/(\d+):(\d+)/);
      if (timeMatch) {
        const minutes = parseInt(timeMatch[1]);
        const seconds = parseInt(timeMatch[2]);
        return minutes + (seconds / 60);
      }
      
      // Look for just minutes
      const minutesMatch = timerText.match(/(\d+)\s*min/i);
      if (minutesMatch) {
        return parseInt(minutesMatch[1]);
      }
      
      return 0;
    } catch {
      return 0;
    }
  }

  /**
   * Fill payment details form
   * @param paymentData - Payment information
   */
  async fillPaymentDetails(paymentData: PaymentData): Promise<void> {
    await this.waitForCheckoutLoaded();
    
    // Fill card number
    if (await this.cardNumberInput.count() > 0) {
      await this.cardNumberInput.clear();
      await this.cardNumberInput.fill(paymentData.cardNumber);
    }
    
    // Fill expiry date
    if (await this.expiryDateInput.count() > 0) {
      await this.expiryDateInput.clear();
      await this.expiryDateInput.fill(paymentData.expiryDate);
    }
    
    // Fill CVV
    if (await this.cvvInput.count() > 0) {
      await this.cvvInput.clear();
      await this.cvvInput.fill(paymentData.cvv);
    }
    
    // Fill cardholder name
    if (await this.cardholderNameInput.count() > 0) {
      await this.cardholderNameInput.clear();
      await this.cardholderNameInput.fill(paymentData.cardholderName);
    }
  }

  /**
   * Click the pay button to process payment
   */
  async clickPay(): Promise<void> {
    await this.payButton.click();
    
    // Wait a moment for processing to start
    await this.page.waitForTimeout(1000);
  }

  /**
   * Wait for payment processing to complete
   * @param timeout - Maximum time to wait in milliseconds
   */
  async waitForPaymentProcessing(timeout: number = 30000): Promise<void> {
    try {
      // Wait for either success redirect or error message
      await Promise.race([
        // Wait for URL change (successful payment)
        this.page.waitForURL('**/confirmation**', { timeout }),
        this.page.waitForURL('**/success**', { timeout }),
        // Wait for error message (failed payment)
        this.errorMessage.waitFor({ timeout: timeout / 2 })
      ]);
    } catch {
      // If neither happens within timeout, continue
    }
  }

  /**
   * Get any error message displayed during checkout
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
   * Check if payment form is visible and ready
   * @returns True if payment form is ready for input
   */
  async isPaymentFormReady(): Promise<boolean> {
    try {
      await this.paymentForm.waitFor({ timeout: 5000 });
      
      const hasCardInput = await this.cardNumberInput.count() > 0;
      const hasPayButton = await this.payButton.count() > 0;
      
      return hasCardInput && hasPayButton;
    } catch {
      return false;
    }
  }

  /**
   * Check if reservation timer is visible and active
   * @returns True if timer is displayed
   */
  async hasActiveReservation(): Promise<boolean> {
    try {
      await this.reservationTimer.waitFor({ timeout: 3000 });
      const timeRemaining = await this.getReservationTimeRemaining();
      return timeRemaining > 0;
    } catch {
      return false;
    }
  }

  /**
   * Verify cart total calculation
   * @returns True if total equals subtotal + service fee + processing fee
   */
  async verifyTotalCalculation(): Promise<boolean> {
    const subtotal = await this.getSubtotal();
    const serviceFee = await this.getServiceFee();
    const processingFee = await this.getProcessingFee();
    const total = await this.getTotal();
    
    const expectedTotal = subtotal + serviceFee + processingFee;
    
    // Allow for small floating point differences
    return Math.abs(total - expectedTotal) < 0.01;
  }

  /**
   * Get cart item count
   * @returns Number of items in cart
   */
  async getCartItemCount(): Promise<number> {
    const items = await this.getCartItems();
    return items.reduce((total, item) => total + item.quantity, 0);
  }

  /**
   * Check if checkout page is properly loaded
   * @returns True if page is loaded with cart or payment form
   */
  async isPageLoaded(): Promise<boolean> {
    try {
      await this.waitForCheckoutLoaded();
      
      const hasCartSummary = await this.cartSummary.count() > 0;
      const hasPaymentForm = await this.paymentForm.count() > 0;
      
      return hasCartSummary || hasPaymentForm;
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
   * Check if payment is currently being processed
   * @returns True if payment processing is in progress
   */
  async isPaymentProcessing(): Promise<boolean> {
    try {
      // Check for loading spinner or disabled pay button
      const hasSpinner = await this.loadingSpinner.isVisible();
      const isPayButtonDisabled = await this.payButton.isDisabled();
      
      return hasSpinner || isPayButtonDisabled;
    } catch {
      return false;
    }
  }

  /**
   * Wait for reservation timer to update
   * @param previousTime - Previous timer value to wait for change
   */
  async waitForTimerUpdate(previousTime: number): Promise<void> {
    try {
      await this.page.waitForFunction(
        (prevTime) => {
          const timerElement = document.querySelector('.timer, .countdown, .reservation-timer, [data-testid="timer"]');
          if (!timerElement) return false;
          
          const timerText = timerElement.textContent || '';
          const timeMatch = timerText.match(/(\d+):(\d+)/);
          if (timeMatch) {
            const minutes = parseInt(timeMatch[1]);
            const seconds = parseInt(timeMatch[2]);
            const currentTime = minutes + (seconds / 60);
            return currentTime !== prevTime;
          }
          return false;
        },
        previousTime,
        { timeout: 5000 }
      );
    } catch {
      // Timer might not update or element might not exist
    }
  }
}