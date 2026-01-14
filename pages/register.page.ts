import { Page, Locator } from '@playwright/test';

/**
 * User registration data interface
 */
export interface UserRegistrationData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

/**
 * Page Object Model for the Registration page
 * Handles all interactions with the registration form and related elements
 */
export class RegisterPage {
  readonly page: Page;
  
  // Locators
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly validationErrors: Locator;
  readonly loginLink: Locator;

  constructor(page: Page) {
    this.page = page;
    
    // Initialize locators based on the actual registration form structure
    // Use the specific IDs from the Angular component
    this.emailInput = page.locator('input[id="register-email"]');
    this.passwordInput = page.locator('input[id="register-password"]');
    this.firstNameInput = page.locator('input[id="firstName"]');
    this.lastNameInput = page.locator('input[id="lastName"]');
    this.submitButton = page.locator('button[type="submit"]:has-text("Create Account"), button[type="submit"]:has-text("Creating account")').last();
    this.errorMessage = page.locator('.text-red-800, .text-red-600, .text-red-400');
    this.validationErrors = page.locator('.text-red-600, .text-red-400');
    this.loginLink = page.locator('button:has-text("Log In")').first();
  }

  /**
   * Navigate to the registration page
   */
  async goto(): Promise<void> {
    // Navigate to /auth since /register redirects there
    await this.page.goto('/auth');
    
    // Use a more lenient wait strategy
    try {
      await this.page.waitForLoadState('networkidle', { timeout: 10000 });
    } catch {
      // If networkidle fails, just wait for domcontentloaded
      await this.page.waitForLoadState('domcontentloaded');
    }
    
    // Click the Register tab to show the registration form
    const registerTab = this.page.locator('button:has-text("Register")');
    await registerTab.click();
    
    // Wait for the registration form to appear
    await this.firstNameInput.waitFor({ timeout: 10000 });
  }

  /**
   * Perform user registration with provided data
   * @param userData - User registration data
   */
  async register(userData: UserRegistrationData): Promise<void> {
    // Fill all fields step by step
    await this.firstNameInput.fill(userData.firstName);
    await this.page.waitForTimeout(200);
    
    await this.lastNameInput.fill(userData.lastName);
    await this.page.waitForTimeout(200);
    
    await this.emailInput.fill(userData.email);
    await this.page.waitForTimeout(200);
    
    await this.passwordInput.fill(userData.password);
    await this.page.waitForTimeout(200);
    
    // Fill confirm password field (it's required)
    const confirmPasswordInput = this.page.locator('input[id="confirmPassword"]');
    await confirmPasswordInput.fill(userData.password);
    await this.page.waitForTimeout(200);
    
    // Check terms checkbox (it's required)
    const termsCheckbox = this.page.locator('input[id="terms"]');
    await termsCheckbox.check();
    await this.page.waitForTimeout(500);
    
    // Submit the form
    await this.submitButton.click({ force: true });
    
    // Wait for response with a simple timeout approach
    try {
      await this.page.waitForURL('**/', { timeout: 5000 });
    } catch {
      // If no redirect, wait a bit and continue (might be error or staying on page)
      await this.page.waitForTimeout(2000);
    }
  }

  /**
   * Fill individual form fields (useful for testing specific validations)
   */
  async fillEmail(email: string): Promise<void> {
    await this.emailInput.fill(email);
  }

  async fillPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  async fillFirstName(firstName: string): Promise<void> {
    await this.firstNameInput.fill(firstName);
  }

  async fillLastName(lastName: string): Promise<void> {
    await this.lastNameInput.fill(lastName);
  }

  /**
   * Submit the registration form
   */
  async submit(): Promise<void> {
    // Check terms checkbox if not already checked
    const termsCheckbox = this.page.locator('input[id="terms"]');
    const isChecked = await termsCheckbox.isChecked();
    if (!isChecked) {
      await termsCheckbox.check();
      await this.page.waitForTimeout(500);
    }
    
    // Force click the submit button
    await this.submitButton.click({ force: true });
    
    // Wait for response with a simple timeout approach
    try {
      await this.page.waitForURL('**/', { timeout: 5000 });
    } catch {
      // If no redirect, wait a bit and continue (might be error or staying on page)
      await this.page.waitForTimeout(2000);
    }
  }

  /**
   * Get the main error message text if present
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
   * Get all validation error messages
   * @returns Array of validation error messages
   */
  async getValidationErrors(): Promise<string[]> {
    try {
      await this.validationErrors.first().waitFor({ timeout: 3000 });
      const errors = await this.validationErrors.allTextContents();
      return errors.filter(error => error.trim().length > 0);
    } catch {
      return [];
    }
  }

  /**
   * Click the login link to navigate to login page
   */
  async clickLoginLink(): Promise<void> {
    await this.loginLink.click();
    
    // Use a more lenient wait strategy
    try {
      await this.page.waitForLoadState('networkidle', { timeout: 5000 });
    } catch {
      // If networkidle fails, just wait for the login form to appear
      await this.page.waitForTimeout(1000);
    }
  }

  /**
   * Check if the registration form is visible and ready
   */
  async isRegistrationFormVisible(): Promise<boolean> {
    try {
      await this.emailInput.waitFor({ timeout: 5000 });
      await this.passwordInput.waitFor({ timeout: 1000 });
      await this.firstNameInput.waitFor({ timeout: 1000 });
      await this.lastNameInput.waitFor({ timeout: 1000 });
      await this.submitButton.waitFor({ timeout: 1000 });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if user is redirected after successful registration
   */
  async isRedirectedAfterRegistration(): Promise<boolean> {
    try {
      // Wait for URL to change from /auth or for success message
      await Promise.race([
        this.page.waitForFunction(() => window.location.pathname === '/', { timeout: 15000 }),
        this.page.waitForSelector('.text-green-800, .text-green-600', { timeout: 15000 })
      ]);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if a specific field has validation error
   * @param fieldName - Name of the field to check
   */
  async hasFieldValidationError(fieldName: 'email' | 'password' | 'firstName' | 'lastName'): Promise<boolean> {
    try {
      // Look for validation error text directly after the field
      const errorSelector = `p.text-red-600, p.text-red-400`;
      const errorElements = await this.page.locator(errorSelector).all();
      
      // Check if any error element contains field-specific text
      for (const errorElement of errorElements) {
        const errorText = await errorElement.textContent() || '';
        const lowerErrorText = errorText.toLowerCase();
        
        // Check for field-specific error messages
        if (fieldName === 'email' && (lowerErrorText.includes('email') || lowerErrorText.includes('valid email'))) {
          return true;
        }
        if (fieldName === 'password' && (lowerErrorText.includes('password') || lowerErrorText.includes('6 characters'))) {
          return true;
        }
        if (fieldName === 'firstName' && (lowerErrorText.includes('first name') || lowerErrorText.includes('required'))) {
          return true;
        }
        if (fieldName === 'lastName' && (lowerErrorText.includes('last name') || lowerErrorText.includes('required'))) {
          return true;
        }
      }
      
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Get validation error for a specific field
   * @param fieldName - Name of the field to get error for
   */
  async getFieldValidationError(fieldName: 'email' | 'password' | 'firstName' | 'lastName'): Promise<string> {
    const fieldLocator = this[`${fieldName}Input`];
    const errorLocator = fieldLocator.locator('..').locator('.field-error, .validation-error, .invalid-feedback');
    
    try {
      await errorLocator.waitFor({ timeout: 2000 });
      return await errorLocator.textContent() || '';
    } catch {
      return '';
    }
  }
}