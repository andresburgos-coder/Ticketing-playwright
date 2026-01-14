import { Page, Locator } from '@playwright/test';

/**
 * Page Object Model for the Login page
 * Handles all interactions with the login form and related elements
 */
export class LoginPage {
  readonly page: Page;
  
  // Locators
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly registerLink: Locator;

  constructor(page: Page) {
    this.page = page;
    
    // Initialize locators based on the actual login form structure
    // Use the specific IDs from the Angular component
    this.emailInput = page.locator('input[id="login-email"]');
    this.passwordInput = page.locator('input[id="login-password"]');
    this.submitButton = page.locator('form button[type="submit"]').first(); // Login form is the first form
    this.errorMessage = page.locator('.text-red-800, .text-red-600, .text-red-400');
    this.registerLink = page.locator('button:has-text("Register")');
  }

  /**
   * Navigate to the login page
   */
  async goto(): Promise<void> {
    // Navigate to /auth since /login redirects there
    await this.page.goto('/auth');
    
    // Use a more lenient wait strategy
    try {
      await this.page.waitForLoadState('networkidle', { timeout: 5000 });
    } catch {
      // If networkidle fails, just wait for domcontentloaded
      await this.page.waitForLoadState('domcontentloaded');
    }
    
    // The login form should be visible by default (login tab is active)
    // Wait for the login form to be ready
    await this.emailInput.waitFor({ timeout: 10000 });
  }

  /**
   * Perform login with email and password
   * @param email - User email
   * @param password - User password
   */
  async login(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    
    // Use force click to handle disabled state
    await this.submitButton.click({ force: true });
    
    // Wait for navigation or error message
    await Promise.race([
      this.page.waitForURL('**', { timeout: 10000 }),
      this.errorMessage.waitFor({ timeout: 5000 }).catch(() => {})
    ]);
    
    // Give additional time for authentication state to be set
    await this.page.waitForTimeout(1000);
  }

  /**
   * Get the error message text if present
   * @returns Error message text or empty string if no error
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
   * Click the register link to navigate to registration page
   */
  async clickRegisterLink(): Promise<void> {
    await this.registerLink.click();
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Check if the login form is visible and ready
   */
  async isLoginFormVisible(): Promise<boolean> {
    try {
      await this.emailInput.waitFor({ timeout: 5000 });
      await this.passwordInput.waitFor({ timeout: 1000 });
      await this.submitButton.waitFor({ timeout: 1000 });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if user is redirected after successful login
   */
  async isRedirectedAfterLogin(): Promise<boolean> {
    try {
      // Wait for URL to change from /auth to home page
      await this.page.waitForFunction(() => window.location.pathname === '/', { timeout: 15000 });
      return true;
    } catch {
      return false;
    }
  }
}