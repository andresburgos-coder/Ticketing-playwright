/**
 * Navigation Helper for E2E Testing
 * Provides common navigation functions and URL management for Playwright tests
 */

import { Page, expect } from '@playwright/test';

export interface NavigationHelper {
  goToHome(): Promise<void>;
  goToLogin(): Promise<void>;
  goToRegister(): Promise<void>;
  goToEvents(): Promise<void>;
  goToEventDetail(eventId: string): Promise<void>;
  goToCheckout(): Promise<void>;
  goToMyTickets(): Promise<void>;
  goToAdminDashboard(): Promise<void>;
  goToCreateEvent(): Promise<void>;
  goToManageEvents(): Promise<void>;
  waitForPageLoad(timeout?: number): Promise<void>;
  waitForNavigation(expectedUrl?: string, timeout?: number): Promise<void>;
  getCurrentUrl(): Promise<string>;
  isOnPage(expectedPath: string): Promise<boolean>;
  refreshPage(): Promise<void>;
  goBack(): Promise<void>;
  goForward(): Promise<void>;
}

/**
 * Navigation helper implementation
 */
export class NavigationHelperImpl implements NavigationHelper {
  private page: Page;
  private baseUrl: string;

  constructor(page: Page, baseUrl: string = 'https://localhost') {
    this.page = page;
    this.baseUrl = baseUrl;
  }

  /**
   * Navigates to home page
   */
  async goToHome(): Promise<void> {
    await this.page.goto(this.baseUrl);
    await this.waitForPageLoad();
  }

  /**
   * Navigates to login page
   */
  async goToLogin(): Promise<void> {
    await this.page.goto(`${this.baseUrl}/login`);
    await this.waitForPageLoad();
    
    // Verify we're on the login page
    await expect(this.page.locator('form input[type="email"], input[name="email"]')).toBeVisible({
      timeout: 10000
    });
  }

  /**
   * Navigates to register page
   */
  async goToRegister(): Promise<void> {
    await this.page.goto(`${this.baseUrl}/register`);
    await this.waitForPageLoad();
    
    // Verify we're on the register page
    await expect(this.page.locator('form input[name="firstName"], input[name="firstname"]')).toBeVisible({
      timeout: 10000
    });
  }

  /**
   * Navigates to events list page
   */
  async goToEvents(): Promise<void> {
    await this.page.goto(`${this.baseUrl}/events`);
    await this.waitForPageLoad();
    
    // Wait for events to load
    await Promise.race([
      this.page.waitForSelector('.event-card, [data-testid="event-card"]', { timeout: 10000 }),
      this.page.waitForSelector('.no-events, [data-testid="no-events"]', { timeout: 10000 }),
      this.page.waitForSelector('.events-loading, [data-testid="loading"]', { timeout: 2000 }).then(() => 
        this.page.waitForSelector('.event-card, [data-testid="event-card"], .no-events', { timeout: 15000 })
      )
    ]);
  }

  /**
   * Navigates to event detail page
   * @param eventId Event ID
   */
  async goToEventDetail(eventId: string): Promise<void> {
    await this.page.goto(`${this.baseUrl}/events/${eventId}`);
    await this.waitForPageLoad();
    
    // Wait for event details to load
    await expect(this.page.locator('.event-title, [data-testid="event-title"], h1')).toBeVisible({
      timeout: 15000
    });
  }

  /**
   * Navigates to checkout page
   */
  async goToCheckout(): Promise<void> {
    await this.page.goto(`${this.baseUrl}/checkout`);
    await this.waitForPageLoad();
    
    // Wait for checkout form or cart summary
    await Promise.race([
      this.page.waitForSelector('.checkout-form, [data-testid="checkout-form"]', { timeout: 10000 }),
      this.page.waitForSelector('.cart-summary, [data-testid="cart-summary"]', { timeout: 10000 }),
      this.page.waitForSelector('.empty-cart, [data-testid="empty-cart"]', { timeout: 10000 })
    ]);
  }

  /**
   * Navigates to my tickets page
   */
  async goToMyTickets(): Promise<void> {
    await this.page.goto(`${this.baseUrl}/my-tickets`);
    await this.waitForPageLoad();
    
    // Wait for tickets to load or empty state
    await Promise.race([
      this.page.waitForSelector('.ticket-card, [data-testid="ticket-card"]', { timeout: 10000 }),
      this.page.waitForSelector('.no-tickets, [data-testid="no-tickets"]', { timeout: 10000 })
    ]);
  }

  /**
   * Navigates to admin dashboard
   */
  async goToAdminDashboard(): Promise<void> {
    await this.page.goto(`${this.baseUrl}/admin/dashboard`);
    await this.waitForPageLoad();
    
    // Wait for dashboard content
    await expect(this.page.locator('.dashboard, [data-testid="dashboard"], .admin-panel')).toBeVisible({
      timeout: 15000
    });
  }

  /**
   * Navigates to create event page
   */
  async goToCreateEvent(): Promise<void> {
    await this.page.goto(`${this.baseUrl}/admin/events/create`);
    await this.waitForPageLoad();
    
    // Wait for event form
    await expect(this.page.locator('form input[name="name"], input[name="eventName"]')).toBeVisible({
      timeout: 10000
    });
  }

  /**
   * Navigates to manage events page
   */
  async goToManageEvents(): Promise<void> {
    await this.page.goto(`${this.baseUrl}/admin/events`);
    await this.waitForPageLoad();
    
    // Wait for events management interface
    await Promise.race([
      this.page.waitForSelector('.events-table, [data-testid="events-table"]', { timeout: 10000 }),
      this.page.waitForSelector('.create-event-button, [data-testid="create-event"]', { timeout: 10000 }),
      this.page.waitForSelector('.no-events, [data-testid="no-events"]', { timeout: 10000 })
    ]);
  }

  /**
   * Waits for page to fully load
   * @param timeout Timeout in milliseconds
   */
  async waitForPageLoad(timeout: number = 30000): Promise<void> {
    // Wait for network to be idle
    await this.page.waitForLoadState('networkidle', { timeout });
    
    // Wait for any loading spinners to disappear
    try {
      await this.page.waitForSelector('.loading, [data-testid="loading"], .spinner', { 
        state: 'hidden', 
        timeout: 5000 
      });
    } catch (error) {
      // Loading spinner might not exist, continue
    }
    
    // Wait for main content to be visible
    await Promise.race([
      this.page.waitForSelector('main, .main-content, [role="main"]', { timeout: 10000 }),
      this.page.waitForSelector('body', { timeout: 5000 }) // Fallback
    ]);
  }

  /**
   * Waits for navigation to complete
   * @param expectedUrl Expected URL pattern
   * @param timeout Timeout in milliseconds
   */
  async waitForNavigation(expectedUrl?: string, timeout: number = 15000): Promise<void> {
    if (expectedUrl) {
      await this.page.waitForURL(expectedUrl, { timeout });
    } else {
      await this.page.waitForLoadState('networkidle', { timeout });
    }
    
    await this.waitForPageLoad(timeout);
  }

  /**
   * Gets current page URL
   * @returns Current URL
   */
  async getCurrentUrl(): Promise<string> {
    return this.page.url();
  }

  /**
   * Checks if currently on expected page
   * @param expectedPath Expected path or URL pattern
   * @returns True if on expected page
   */
  async isOnPage(expectedPath: string): Promise<boolean> {
    const currentUrl = await this.getCurrentUrl();
    
    // Handle both full URLs and path-only patterns
    if (expectedPath.startsWith('http')) {
      return currentUrl === expectedPath;
    } else {
      return currentUrl.includes(expectedPath);
    }
  }

  /**
   * Refreshes the current page
   */
  async refreshPage(): Promise<void> {
    await this.page.reload();
    await this.waitForPageLoad();
  }

  /**
   * Navigates back in browser history
   */
  async goBack(): Promise<void> {
    await this.page.goBack();
    await this.waitForPageLoad();
  }

  /**
   * Navigates forward in browser history
   */
  async goForward(): Promise<void> {
    await this.page.goForward();
    await this.waitForPageLoad();
  }

  /**
   * Clicks on navigation link by text
   * @param linkText Link text to click
   */
  async clickNavLink(linkText: string): Promise<void> {
    const link = this.page.locator(`a:has-text("${linkText}"), button:has-text("${linkText}")`).first();
    await expect(link).toBeVisible({ timeout: 10000 });
    await link.click();
    await this.waitForNavigation();
  }

  /**
   * Clicks on navigation link by data-testid
   * @param testId Test ID of the navigation element
   */
  async clickNavById(testId: string): Promise<void> {
    const element = this.page.locator(`[data-testid="${testId}"]`);
    await expect(element).toBeVisible({ timeout: 10000 });
    await element.click();
    await this.waitForNavigation();
  }

  /**
   * Waits for specific page to load by checking URL and content
   * @param urlPattern URL pattern to match
   * @param contentSelector Selector for content that should be visible
   * @param timeout Timeout in milliseconds
   */
  async waitForSpecificPage(urlPattern: string, contentSelector: string, timeout: number = 15000): Promise<void> {
    await this.page.waitForURL(urlPattern, { timeout });
    await expect(this.page.locator(contentSelector)).toBeVisible({ timeout });
  }

  /**
   * Handles authentication redirects
   * @param targetUrl URL to navigate to after authentication
   */
  async handleAuthRedirect(targetUrl: string): Promise<void> {
    const currentUrl = await this.getCurrentUrl();
    
    // If redirected to login, wait for authentication
    if (currentUrl.includes('/login')) {
      // Wait for authentication to complete and redirect
      await this.page.waitForURL(targetUrl, { timeout: 30000 });
    }
    
    await this.waitForPageLoad();
  }

  /**
   * Scrolls to element and ensures it's visible
   * @param selector Element selector
   */
  async scrollToElement(selector: string): Promise<void> {
    const element = this.page.locator(selector);
    await element.scrollIntoViewIfNeeded();
    await expect(element).toBeVisible();
  }

  /**
   * Waits for and clicks element with retry logic
   * @param selector Element selector
   * @param timeout Timeout in milliseconds
   */
  async waitAndClick(selector: string, timeout: number = 10000): Promise<void> {
    const element = this.page.locator(selector);
    await expect(element).toBeVisible({ timeout });
    await element.click();
  }

  /**
   * Checks if page has loaded successfully (no error states)
   * @returns True if page loaded successfully
   */
  async isPageLoadedSuccessfully(): Promise<boolean> {
    try {
      // Check for common error indicators
      const errorSelectors = [
        '.error-page',
        '[data-testid="error"]',
        '.not-found',
        '.server-error',
        'h1:has-text("404")',
        'h1:has-text("500")',
        'h1:has-text("Error")'
      ];

      for (const selector of errorSelectors) {
        const errorElement = this.page.locator(selector);
        if (await errorElement.isVisible({ timeout: 1000 })) {
          return false;
        }
      }

      return true;
    } catch (error) {
      return true; // If we can't check, assume it's loaded
    }
  }

  /**
   * Gets page title
   * @returns Page title
   */
  async getPageTitle(): Promise<string> {
    return await this.page.title();
  }

  /**
   * Waits for page title to match expected value
   * @param expectedTitle Expected page title
   * @param timeout Timeout in milliseconds
   */
  async waitForTitle(expectedTitle: string, timeout: number = 10000): Promise<void> {
    await this.page.waitForFunction(
      (title) => document.title === title,
      expectedTitle,
      { timeout }
    );
  }

  /**
   * Takes screenshot of current page
   * @param filename Screenshot filename
   */
  async takeScreenshot(filename: string): Promise<void> {
    await this.page.screenshot({ 
      path: `screenshots/${filename}`,
      fullPage: true 
    });
  }
}

/**
 * Factory function to create navigation helper
 */
export function createNavigationHelper(page: Page, baseUrl?: string): NavigationHelper {
  return new NavigationHelperImpl(page, baseUrl);
}

/**
 * Navigation utilities for common patterns
 */
export class NavigationUtils {
  private page: Page;
  private helper: NavigationHelper;

  constructor(page: Page, baseUrl?: string) {
    this.page = page;
    this.helper = createNavigationHelper(page, baseUrl);
  }

  /**
   * Performs complete login flow and navigates to target page
   * @param email User email
   * @param password User password
   * @param targetPage Target page to navigate to after login
   */
  async loginAndNavigateTo(email: string, password: string, targetPage: string): Promise<void> {
    await this.helper.goToLogin();
    
    // Fill login form
    await this.page.fill('input[type="email"], input[name="email"]', email);
    await this.page.fill('input[type="password"], input[name="password"]', password);
    await this.page.click('button[type="submit"]');
    
    // Wait for login to complete
    await this.helper.waitForNavigation();
    
    // Navigate to target page
    await this.page.goto(targetPage);
    await this.helper.waitForPageLoad();
  }

  /**
   * Ensures user is on correct page, navigates if needed
   * @param expectedPath Expected page path
   */
  async ensureOnPage(expectedPath: string): Promise<void> {
    const isOnCorrectPage = await this.helper.isOnPage(expectedPath);
    
    if (!isOnCorrectPage) {
      await this.page.goto(expectedPath);
      await this.helper.waitForPageLoad();
    }
  }

  /**
   * Breadcrumb navigation helper
   * @param breadcrumbText Breadcrumb text to click
   */
  async clickBreadcrumb(breadcrumbText: string): Promise<void> {
    const breadcrumb = this.page.locator(`.breadcrumb a:has-text("${breadcrumbText}"), .breadcrumbs a:has-text("${breadcrumbText}")`);
    await expect(breadcrumb).toBeVisible();
    await breadcrumb.click();
    await this.helper.waitForNavigation();
  }
}