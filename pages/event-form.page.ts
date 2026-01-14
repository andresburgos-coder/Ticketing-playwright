import { Page, Locator } from '@playwright/test';

/**
 * Event form data interface
 */
export interface EventFormData {
  name: string;
  date: string;
  location: string;
  venueName: string;
  imageUrl?: string;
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
 * Page Object Model for the Event Form page (Admin/Organizer)
 * Handles all interactions with event creation and editing forms
 */
export class EventFormPage {
  readonly page: Page;
  
  // Basic Event Information Locators
  readonly nameInput: Locator;
  readonly dateInput: Locator;
  readonly locationInput: Locator;
  readonly venueNameInput: Locator;
  readonly descriptionInput: Locator;
  readonly imageUpload: Locator;
  readonly categorySelect: Locator;
  
  // Ticket Configuration Locators
  readonly ticketConfigSection: Locator;
  readonly addTicketTypeButton: Locator;
  readonly ticketTypeCards: Locator;
  readonly removeTicketButtons: Locator;
  
  // Form Control Locators
  readonly submitButton: Locator;
  readonly cancelButton: Locator;
  readonly saveButton: Locator;
  readonly previewButton: Locator;
  
  // Validation and Status Locators
  readonly validationErrors: Locator;
  readonly errorMessage: Locator;
  readonly successMessage: Locator;
  readonly loadingSpinner: Locator;

  constructor(page: Page) {
    this.page = page;
    
    // Initialize locators for event form elements
    this.nameInput = page.locator('input[name="name"], input[id="name"], input[placeholder*="nombre"], input[placeholder*="name"]');
    this.dateInput = page.locator('input[type="date"], input[type="datetime-local"], input[name="date"], input[id="date"]');
    this.locationInput = page.locator('input[name="location"], input[id="location"], input[placeholder*="ubicación"], input[placeholder*="location"]');
    this.venueNameInput = page.locator('input[name="venueName"], input[name="venue"], input[id="venue"], input[placeholder*="venue"]');
    this.descriptionInput = page.locator('textarea[name="description"], textarea[id="description"], .description-input');
    this.imageUpload = page.locator('input[type="file"], .image-upload, [data-testid="image-upload"]');
    this.categorySelect = page.locator('select[name="category"], select[id="category"], .category-select');
    
    // Ticket configuration elements
    this.ticketConfigSection = page.locator('.ticket-config, .ticket-section, [data-testid="ticket-config"]');
    this.addTicketTypeButton = page.locator('button:has-text("Agregar"), button:has-text("Add"), .add-ticket, [data-testid="add-ticket"]');
    this.ticketTypeCards = page.locator('.ticket-type-card, .ticket-config-item, [data-testid="ticket-type"]');
    this.removeTicketButtons = page.locator('.remove-ticket, .delete-ticket, button:has-text("Eliminar")');
    
    // Form controls
    this.submitButton = page.locator('button[type="submit"], button:has-text("Crear"), button:has-text("Create"), button:has-text("Guardar")');
    this.cancelButton = page.locator('button:has-text("Cancelar"), button:has-text("Cancel"), .cancel-button');
    this.saveButton = page.locator('button:has-text("Guardar"), button:has-text("Save"), .save-button');
    this.previewButton = page.locator('button:has-text("Preview"), button:has-text("Vista previa"), .preview-button');
    
    // Validation and status
    this.validationErrors = page.locator('.field-error, .validation-error, .invalid-feedback, .error-text');
    this.errorMessage = page.locator('.error, .alert-danger, [data-testid="error-message"], .error-message');
    this.successMessage = page.locator('.success, .alert-success, [data-testid="success-message"], .success-message');
    this.loadingSpinner = page.locator('.loading, .spinner, [data-testid="loading"], .loader');
  }

  /**
   * Navigate to the event creation form
   */
  async goto(): Promise<void> {
    await this.page.goto('/admin/events/create');
    await this.page.waitForLoadState('networkidle');
    await this.waitForFormLoaded();
  }

  /**
   * Navigate to event edit form
   * @param eventId - ID of the event to edit
   */
  async gotoEdit(eventId: string): Promise<void> {
    await this.page.goto(`/admin/events/${eventId}/edit`);
    await this.page.waitForLoadState('networkidle');
    await this.waitForFormLoaded();
  }

  /**
   * Wait for the form to be fully loaded
   */
  async waitForFormLoaded(): Promise<void> {
    try {
      // Wait for loading spinner to disappear if present
      await this.loadingSpinner.waitFor({ state: 'hidden', timeout: 5000 });
    } catch {
      // Loading spinner might not be present
    }

    try {
      // Wait for main form elements to be visible
      await this.nameInput.waitFor({ timeout: 10000 });
      await this.submitButton.waitFor({ timeout: 5000 });
    } catch {
      throw new Error('Event form failed to load');
    }
  }

  /**
   * Fill basic event details
   * @param eventData - Event form data
   */
  async fillEventDetails(eventData: EventFormData): Promise<void> {
    await this.waitForFormLoaded();
    
    // Fill basic information
    await this.nameInput.fill(eventData.name);
    await this.dateInput.fill(eventData.date);
    await this.locationInput.fill(eventData.location);
    await this.venueNameInput.fill(eventData.venueName);
    
    // Fill description if input exists
    if (await this.descriptionInput.count() > 0) {
      await this.descriptionInput.fill('Event description'); // Default description
    }
  }

  /**
   * Add a ticket configuration
   * @param config - Ticket configuration to add
   */
  async addTicketConfiguration(config: TicketConfig): Promise<void> {
    await this.waitForFormLoaded();
    
    // Click add ticket type button
    await this.addTicketTypeButton.click();
    
    // Wait for new ticket card to appear
    await this.page.waitForTimeout(1000);
    
    // Get the last (newly added) ticket configuration card
    const ticketCards = await this.ticketTypeCards.all();
    const newCard = ticketCards[ticketCards.length - 1];
    
    if (!newCard) {
      throw new Error('Failed to add new ticket configuration');
    }
    
    // Fill ticket configuration details
    await this.fillTicketConfigurationCard(newCard, config);
  }

  /**
   * Fill a specific ticket configuration card
   * @param card - The ticket card locator
   * @param config - Ticket configuration data
   */
  private async fillTicketConfigurationCard(card: Locator, config: TicketConfig): Promise<void> {
    // Fill ticket type
    const typeSelect = card.locator('select[name*="type"], select[id*="type"], .type-select');
    const typeInput = card.locator('input[name*="type"], input[id*="type"]');
    
    if (await typeSelect.count() > 0) {
      await typeSelect.selectOption(config.type);
    } else if (await typeInput.count() > 0) {
      await typeInput.fill(config.type);
    } else {
      // Look for radio buttons or other type selectors
      const typeOption = card.locator(`input[value="${config.type}"], button:has-text("${config.type}")`);
      if (await typeOption.count() > 0) {
        await typeOption.click();
      }
    }
    
    // Fill price
    const priceInput = card.locator('input[name*="price"], input[id*="price"], input[type="number"]').first();
    if (await priceInput.count() > 0) {
      await priceInput.fill(config.price.toString());
    }
    
    // Fill quantity
    const quantityInput = card.locator('input[name*="quantity"], input[name*="qty"], input[id*="quantity"]');
    if (await quantityInput.count() > 0) {
      await quantityInput.fill(config.quantity.toString());
    }
    
    // Fill currency if field exists
    const currencySelect = card.locator('select[name*="currency"], select[id*="currency"]');
    if (await currencySelect.count() > 0) {
      await currencySelect.selectOption(config.currency);
    }
  }

  /**
   * Remove a ticket configuration by index
   * @param index - Index of the ticket configuration to remove (0-based)
   */
  async removeTicketConfiguration(index: number): Promise<void> {
    const ticketCards = await this.ticketTypeCards.all();
    
    if (index >= ticketCards.length) {
      throw new Error(`Ticket configuration at index ${index} does not exist`);
    }
    
    const cardToRemove = ticketCards[index];
    const removeButton = cardToRemove.locator('.remove-ticket, .delete-ticket, button:has-text("Eliminar"), button:has-text("Remove")');
    
    if (await removeButton.count() > 0) {
      await removeButton.click();
      
      // Wait for confirmation dialog if it appears
      const confirmButton = this.page.locator('button:has-text("Confirmar"), button:has-text("Yes"), button:has-text("Delete")');
      if (await confirmButton.isVisible({ timeout: 2000 })) {
        await confirmButton.click();
      }
    } else {
      throw new Error('Remove button not found for ticket configuration');
    }
  }

  /**
   * Upload an event image
   * @param filePath - Path to the image file
   */
  async uploadImage(filePath: string): Promise<void> {
    await this.waitForFormLoaded();
    
    if (await this.imageUpload.count() > 0) {
      await this.imageUpload.setInputFiles(filePath);
      
      // Wait for upload to complete
      await this.page.waitForTimeout(2000);
    } else {
      console.warn('Image upload field not found');
    }
  }

  /**
   * Submit the event form
   */
  async submit(): Promise<void> {
    await this.submitButton.click();
    
    // Wait for form submission to complete
    await Promise.race([
      this.page.waitForURL('**/events**', { timeout: 15000 }),
      this.successMessage.waitFor({ timeout: 10000 }),
      this.errorMessage.waitFor({ timeout: 10000 })
    ]);
  }

  /**
   * Save the event as draft
   */
  async save(): Promise<void> {
    if (await this.saveButton.count() > 0) {
      await this.saveButton.click();
      
      // Wait for save confirmation
      await Promise.race([
        this.successMessage.waitFor({ timeout: 10000 }),
        this.errorMessage.waitFor({ timeout: 10000 })
      ]);
    } else {
      // If no separate save button, use submit
      await this.submit();
    }
  }

  /**
   * Cancel form and go back
   */
  async cancel(): Promise<void> {
    await this.cancelButton.click();
    
    // Handle confirmation dialog if it appears
    const confirmButton = this.page.locator('button:has-text("Confirmar"), button:has-text("Yes"), button:has-text("Leave")');
    if (await confirmButton.isVisible({ timeout: 2000 })) {
      await confirmButton.click();
    }
    
    await this.page.waitForLoadState('networkidle');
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
   * Get the main error message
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
   * Get the success message
   * @returns Success message text or empty string
   */
  async getSuccessMessage(): Promise<string> {
    try {
      await this.successMessage.waitFor({ timeout: 3000 });
      return await this.successMessage.textContent() || '';
    } catch {
      return '';
    }
  }

  /**
   * Check if the form has validation errors
   * @returns True if validation errors are present
   */
  async hasValidationErrors(): Promise<boolean> {
    const errors = await this.getValidationErrors();
    return errors.length > 0;
  }

  /**
   * Get the number of ticket configurations currently added
   * @returns Number of ticket configurations
   */
  async getTicketConfigurationCount(): Promise<number> {
    return await this.ticketTypeCards.count();
  }

  /**
   * Check if the form is properly loaded and ready for input
   * @returns True if form is ready
   */
  async isFormReady(): Promise<boolean> {
    try {
      await this.waitForFormLoaded();
      
      // Check if essential form elements are present and enabled
      const nameReady = await this.nameInput.isEnabled();
      const dateReady = await this.dateInput.isEnabled();
      const submitReady = await this.submitButton.isEnabled();
      
      return nameReady && dateReady && submitReady;
    } catch {
      return false;
    }
  }

  /**
   * Preview the event (if preview functionality exists)
   */
  async preview(): Promise<void> {
    if (await this.previewButton.count() > 0) {
      await this.previewButton.click();
      await this.page.waitForLoadState('networkidle');
    } else {
      console.warn('Preview button not found');
    }
  }

  /**
   * Fill complete event form with all data
   * @param eventData - Complete event data including ticket configurations
   */
  async fillCompleteForm(eventData: EventFormData): Promise<void> {
    // Fill basic event details
    await this.fillEventDetails(eventData);
    
    // Add all ticket configurations
    for (const ticketConfig of eventData.ticketConfigurations) {
      await this.addTicketConfiguration(ticketConfig);
    }
    
    // Upload image if provided
    if (eventData.imageUrl) {
      await this.uploadImage(eventData.imageUrl);
    }
  }

  /**
   * Check if user has permission to access this form
   * @returns True if form is accessible (not redirected to login)
   */
  async hasAccess(): Promise<boolean> {
    try {
      await this.waitForFormLoaded();
      return !this.page.url().includes('/login');
    } catch {
      return false;
    }
  }
}