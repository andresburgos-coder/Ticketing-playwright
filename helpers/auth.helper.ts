/**
 * Authentication Helper for E2E Testing
 * Provides reusable authentication functions for Playwright tests
 */

import { Page, expect } from '@playwright/test';
import { UserRegistrationData, UserCredentials } from '../fixtures/user.fixtures';

export interface AuthHelper {
  login(page: Page, email: string, password: string): Promise<void>;
  loginAsAdmin(page: Page): Promise<void>;
  loginAsBuyer(page: Page): Promise<void>;
  logout(page: Page): Promise<void>;
  register(page: Page, userData: UserRegistrationData): Promise<void>;
  getAuthToken(page: Page): Promise<string | null>;
  isAuthenticated(page: Page): Promise<boolean>;
  getCsrfToken(page: Page): Promise<string>;
}

/**
 * Authentication helper implementation
 */
export class AuthHelperImpl implements AuthHelper {
  private readonly baseUrl: string;
  private readonly apiUrl: string;

  constructor(baseUrl: string = 'https://localhost', apiUrl: string = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
    this.apiUrl = apiUrl;
  }

  /**
   * Performs login with email and password
   * @param page Playwright page instance
   * @param email User email
   * @param password User password
   */
  async login(page: Page, email: string, password: string): Promise<void> {
    // Navigate to auth page (login redirects there)
    await page.goto(`${this.baseUrl}/auth`);
    await page.waitForLoadState('networkidle');
    
    // Ensure we're on the login tab (should be default) - use first() to avoid strict mode violation
    const loginTab = page.locator('button:has-text("Log In")').first();
    await loginTab.click();
    
    // Wait for login form to be visible
    await page.locator('input[id="login-email"]').waitFor({ timeout: 10000 });
    
    // Fill login form using specific IDs
    await page.locator('input[id="login-email"]').fill(email);
    await page.locator('input[id="login-password"]').fill(password);
    
    // Submit form - use the first submit button (login form)
    await page.locator('form button[type="submit"]').first().click();
    
    // Wait for navigation or success indicator
    await Promise.race([
      page.waitForURL('**/', { timeout: 15000 }),
      page.waitForURL('**/dashboard', { timeout: 15000 }),
      page.waitForURL('**/events', { timeout: 15000 }),
      page.waitForTimeout(5000) // Fallback timeout
    ]);
    
    // Give the app time to set authentication state
    await page.waitForTimeout(2000);
  }

  /**
   * Login as admin user using predefined credentials
   * @param page Playwright page instance
   */
  async loginAsAdmin(page: Page): Promise<void> {
    // Use the correct admin credentials
    const adminEmail = 'admin@ticketapp.compass';
    const adminPassword = 'admin123';
    
    await this.login(page, adminEmail, adminPassword);
    
    // Verify authentication worked
    const isAuth = await this.isAuthenticated(page);
    if (!isAuth) {
      throw new Error('Admin login failed - user is not authenticated');
    }
  }

  /**
   * Login as buyer user using predefined credentials
   * @param page Playwright page instance
   */
  async loginAsBuyer(page: Page): Promise<void> {
    // Use existing buyer credentials or create if needed
    const buyerEmail = 'existing.buyer@test.com';
    const buyerPassword = 'ExistingBuyer123';
    
    await this.login(page, buyerEmail, buyerPassword);
  }

  /**
   * Performs logout
   * @param page Playwright page instance
   */
  async logout(page: Page): Promise<void> {
    // Look for logout button or user menu (including Spanish text)
    const logoutSelectors = [
      'button:has-text("Cerrar sesión")',  // Spanish - this is what we see in the app
      '[data-testid="logout-button"]',
      'button:has-text("Cerrar")',
      'button:has-text("Logout")',
      'button:has-text("Salir")',
      '.logout-button',
      '.user-menu button'
    ];

    let logoutClicked = false;
    
    for (const selector of logoutSelectors) {
      try {
        const element = await page.locator(selector).first();
        if (await element.isVisible({ timeout: 2000 })) {
          await element.click();
          logoutClicked = true;
          break;
        }
      } catch (error) {
        // Continue to next selector
      }
    }

    // If no direct logout button, try user menu dropdown
    if (!logoutClicked) {
      try {
        // Click user menu/profile
        await page.click('.user-profile, .user-menu, [data-testid="user-menu"]');
        await page.waitForTimeout(500); // Wait for dropdown
        
        // Click logout in dropdown
        await page.click('button:has-text("Cerrar"), button:has-text("Logout"), .logout-option');
        logoutClicked = true;
      } catch (error) {
        // Fallback: clear storage manually
        await page.evaluate(() => {
          localStorage.clear();
          sessionStorage.clear();
        });
      }
    }

    if (logoutClicked) {
      // Wait for redirect - could be to login, auth, or home page
      await Promise.race([
        page.waitForURL('**/login', { timeout: 10000 }),
        page.waitForURL('**/auth', { timeout: 10000 }),
        page.waitForURL('**/', { timeout: 10000 }),
        page.waitForTimeout(3000) // Fallback
      ]);
    }

    // Verify logout was successful
    const isLoggedOut = !(await this.isAuthenticated(page));
    if (!isLoggedOut) {
      // Force logout by clearing storage
      await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
      });
      await page.reload();
    }
  }

  /**
   * Performs user registration
   * @param page Playwright page instance
   * @param userData User registration data
   */
  async register(page: Page, userData: UserRegistrationData): Promise<void> {
    // Navigate to auth page (register redirects there)
    await page.goto(`${this.baseUrl}/auth`);
    await page.waitForLoadState('networkidle');
    
    // Click the Register tab
    const registerTab = page.locator('button:has-text("Register")');
    await registerTab.click();
    
    // Wait for registration form
    await page.locator('input[id="firstName"]').waitFor({ timeout: 10000 });
    
    // Fill registration form using specific IDs
    await page.locator('input[id="firstName"]').fill(userData.firstName);
    await page.locator('input[id="lastName"]').fill(userData.lastName);
    await page.locator('input[id="register-email"]').fill(userData.email);
    await page.locator('input[id="register-password"]').fill(userData.password);
    await page.locator('input[id="confirmPassword"]').fill(userData.password);
    
    // Check terms checkbox
    await page.locator('input[id="terms"]').check();
    
    // Submit form - use the second submit button (register form)
    await page.locator('form button[type="submit"]').last().click();
    
    // Wait for success or redirect
    await Promise.race([
      page.waitForURL('**/', { timeout: 15000 }),
      page.waitForSelector('.text-green-800, .text-green-600', { timeout: 15000 }),
      page.waitForTimeout(5000) // Fallback
    ]);
  }

  /**
   * Gets the authentication token from browser storage
   * @param page Playwright page instance
   * @returns JWT token or null if not found
   */
  async getAuthToken(page: Page): Promise<string | null> {
    try {
      return await page.evaluate(() => {
        // Check multiple possible storage locations
        const tokenKeys = ['accessToken', 'token', 'authToken', 'jwt', 'access_token', 'auth_token'];
        
        // Check localStorage first
        for (const key of tokenKeys) {
          const token = localStorage.getItem(key);
          if (token && token.length > 10) return token; // Basic validation
        }
        
        // Check sessionStorage
        for (const key of tokenKeys) {
          const token = sessionStorage.getItem(key);
          if (token && token.length > 10) return token; // Basic validation
        }
        
        return null;
      });
    } catch (error) {
      // Handle cases where localStorage is not accessible (e.g., file:// protocol)
      return null;
    }
  }

  /**
   * Checks if user is currently authenticated
   * @param page Playwright page instance
   * @returns true if authenticated, false otherwise
   */
  async isAuthenticated(page: Page): Promise<boolean> {
    // First check if we're on the auth page - if so, we're not authenticated
    const currentUrl = page.url();
    if (currentUrl.includes('/auth')) {
      return false;
    }
    
    // Check for auth token in storage (prioritize accessToken as that's what the app uses)
    const token = await page.evaluate(() => {
      return localStorage.getItem('accessToken') || 
             sessionStorage.getItem('accessToken') ||
             localStorage.getItem('token') ||
             sessionStorage.getItem('token') ||
             localStorage.getItem('authToken') ||
             sessionStorage.getItem('authToken');
    });
    
    if (token && token.length > 20) {
      return true;
    }
    
    // Check for UI indicators of authentication (including Spanish text)
    const authIndicators = [
      'button:has-text("Cerrar sesión")',  // Spanish - this is what we see in the app
      'button:has-text("Cerrar")',
      'button:has-text("Logout")',
      'button:has-text("Salir")',
      '[data-testid="logout-button"]',
      '.logout-button'
    ];
    
    for (const selector of authIndicators) {
      try {
        const isVisible = await page.locator(selector).first().isVisible({ timeout: 1000 });
        if (isVisible) return true;
      } catch (error) {
        // Continue checking other indicators
      }
    }
    
    return false;
  }

  /**
   * Gets CSRF token for API requests
   * @param page Playwright page instance
   * @returns CSRF token string
   */
  async getCsrfToken(page: Page): Promise<string> {
    // First try to get from meta tag
    const metaToken = await page.locator('meta[name="csrf-token"]').getAttribute('content');
    if (metaToken) return metaToken;
    
    // Try to get from API endpoint
    try {
      const response = await page.request.get(`${this.apiUrl}/csrf-token`);
      if (response.ok()) {
        const data = await response.json();
        return data.csrfToken || data.token || '';
      }
    } catch (error) {
      console.warn('Failed to fetch CSRF token from API:', error);
    }
    
    // Try to get from cookies
    const cookies = await page.context().cookies();
    const csrfCookie = cookies.find(cookie => 
      cookie.name.toLowerCase().includes('csrf') || 
      cookie.name.toLowerCase().includes('xsrf')
    );
    
    if (csrfCookie) return csrfCookie.value;
    
    // Fallback: try to get from localStorage/sessionStorage
    const storageToken = await page.evaluate(() => {
      return localStorage.getItem('csrfToken') || 
             sessionStorage.getItem('csrfToken') || 
             localStorage.getItem('_token') ||
             sessionStorage.getItem('_token') || '';
    });
    
    return storageToken;
  }

  /**
   * Waits for authentication state to change
   * @param page Playwright page instance
   * @param expectedState Expected authentication state
   * @param timeout Timeout in milliseconds
   */
  async waitForAuthState(page: Page, expectedState: boolean, timeout: number = 10000): Promise<void> {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      const currentState = await this.isAuthenticated(page);
      if (currentState === expectedState) {
        return;
      }
      await page.waitForTimeout(500);
    }
    
    throw new Error(`Authentication state did not change to ${expectedState} within ${timeout}ms`);
  }

  /**
   * Ensures user is logged out before starting a test
   * @param page Playwright page instance
   */
  async ensureLoggedOut(page: Page): Promise<void> {
    try {
      const isAuth = await this.isAuthenticated(page);
      if (isAuth) {
        await this.logout(page);
      }
    } catch (error) {
      // If we can't check auth status, try to clear storage anyway
      try {
        await page.evaluate(() => {
          localStorage.clear();
          sessionStorage.clear();
        });
      } catch (storageError) {
        // If storage is not accessible, that's fine - user is likely not authenticated
      }
    }
  }

  /**
   * Ensures user is logged in with specific credentials
   * @param page Playwright page instance
   * @param credentials User credentials
   */
  async ensureLoggedIn(page: Page, credentials: UserCredentials): Promise<void> {
    const isAuth = await this.isAuthenticated(page);
    if (!isAuth) {
      await this.login(page, credentials.email, credentials.password);
    }
  }
}

/**
 * Default auth helper instance
 */
export const authHelper = new AuthHelperImpl();

/**
 * Factory function to create auth helper with custom URLs
 */
export function createAuthHelper(baseUrl?: string, apiUrl?: string): AuthHelper {
  return new AuthHelperImpl(baseUrl, apiUrl);
}