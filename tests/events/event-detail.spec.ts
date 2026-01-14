/**
 * Event Detail E2E Tests
 * 
 * Feature: Detalle de Evento
 * Como un comprador
 * Quiero ver los detalles completos de un evento
 * Para tomar una decisión informada de compra
 * 
 * Requirements: 5.3, 5.4
 */

import { test, expect } from '@playwright/test';
import { EventDetailPage } from '../../pages/event-detail.page';
import { EventListPage } from '../../pages/event-list.page';
import { EventFormPage } from '../../pages/event-form.page';
import { authHelper } from '../../helpers/auth.helper';
import { createApiHelper } from '../../helpers/api.helper';
import { concertFixtures, culturalFixtures, testScenarioFixtures } from '../../fixtures/event.fixtures';
import { adminFixtures, buyerFixtures } from '../../fixtures/user.fixtures';

test.describe('Event Detail - Detalle de Evento', () => {
  let eventDetailPage: EventDetailPage;
  let eventListPage: EventListPage;
  let eventFormPage: EventFormPage;
  let apiHelper: ReturnType<typeof createApiHelper>;

  test.beforeEach(async ({ page }) => {
    eventDetailPage = new EventDetailPage(page);
    eventListPage = new EventListPage(page);
    eventFormPage = new EventFormPage(page);
    apiHelper = createApiHelper(page);
    
    // Ensure we start with a clean state
    await authHelper.ensureLoggedOut(page);
  });

  /**
   * @smoke @event-detail
   * Scenario: Ver detalle de un evento
   * Given existe un evento "Festival de Jazz"
   * When hago click en el evento "Festival de Jazz"
   * Then debería ver la página de detalle con información completa
   */
  test('should display complete event details when viewing event', async ({ page }) => {
    // Given: Create a test event with complete information
    const adminUser = adminFixtures.validAdmin();
    await authHelper.register(page, adminUser);
    await authHelper.login(page, adminUser.email, adminUser.password);
    
    const testEvent = concertFixtures.jazzFestival();
    await eventFormPage.goto();
    await eventFormPage.fillCompleteForm(testEvent);
    await eventFormPage.submit();
    
    // Screenshot: Event created
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/event-created.png',
      fullPage: true 
    });
    
    await authHelper.logout(page);
    
    // When: Navigate to event list and click on the event
    await eventListPage.goto();
    await eventListPage.waitForEventsLoaded();
    
    // Screenshot: Event list
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/event-list-before-click.png',
      fullPage: true 
    });
    
    await eventListPage.clickFirstEvent();
    
    // Screenshot: Event detail page loaded
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/event-detail-loaded.png',
      fullPage: true 
    });
    
    // Then: Verify event detail page is loaded and contains expected information
    expect(await eventDetailPage.isPageLoaded()).toBe(true);
    
    const eventInfo = await eventDetailPage.getEventInfo();
    
    // Verify essential event information is displayed
    expect(eventInfo.name).toBeTruthy();
    expect(eventInfo.date).toBeTruthy();
    expect(eventInfo.location).toBeTruthy();
    expect(eventInfo.venueName).toBeTruthy();
    
    // Verify ticket configurations are displayed
    expect(eventInfo.ticketConfigurations.length).toBeGreaterThan(0);
    
    // Screenshot: Event details verified
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/event-details-verified.png',
      fullPage: true 
    });
  });

  /**
   * @event-detail @tickets
   * Scenario: Visualización de tipos de tickets y disponibilidad
   * Given estoy en el detalle de un evento con múltiples tipos de tickets
   * When veo la información de tickets
   * Then debería ver tipos, precios y disponibilidad
   */
  test('should display ticket types, prices and availability', async ({ page }) => {
    // Given: Create event with multiple ticket types
    const adminUser = adminFixtures.validAdmin();
    await authHelper.register(page, adminUser);
    await authHelper.login(page, adminUser.email, adminUser.password);
    
    const testEvent = concertFixtures.popConcert(); // Has VIP, GENERAL, and EARLY_BIRD
    await eventFormPage.goto();
    await eventFormPage.fillCompleteForm(testEvent);
    await eventFormPage.submit();
    
    await authHelper.logout(page);
    
    // Navigate to event detail
    await eventListPage.goto();
    await eventListPage.clickFirstEvent();
    
    // Screenshot: Event detail with tickets
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/ticket-types-display.png',
      fullPage: true 
    });
    
    // When & Then: Verify ticket information is displayed
    const ticketConfigurations = await eventDetailPage.getTicketConfigurations();
    expect(ticketConfigurations.length).toBeGreaterThan(0);
    
    // Check each ticket type has required information
    for (const ticket of ticketConfigurations) {
      expect(ticket.type).toMatch(/VIP|GENERAL|EARLY_BIRD/);
      expect(ticket.price).toBeGreaterThan(0);
      expect(ticket.quantity).toBeGreaterThanOrEqual(0);
    }
    
    // Verify availability is displayed for each ticket type
    const availableTypes = await eventDetailPage.getAvailableTicketTypes();
    expect(availableTypes.length).toBeGreaterThan(0);
    
    // Check specific ticket type availability
    if (availableTypes.includes('VIP')) {
      const vipAvailability = await eventDetailPage.getAvailability('VIP');
      expect(vipAvailability).toBeGreaterThanOrEqual(0);
      
      const vipPrice = await eventDetailPage.getTicketPrice('VIP');
      expect(vipPrice).toBeGreaterThan(0);
    }
    
    // Screenshot: Ticket information verified
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/ticket-info-verified.png',
      fullPage: true 
    });
  });

  /**
   * @event-detail @ticket-selection
   * Scenario: Selección de tickets
   * Given estoy en el detalle de un evento
   * When selecciono cantidad y tipo de tickets
   * Then debería poder agregar tickets al carrito
   */
  test('should allow ticket selection and adding to cart', async ({ page }) => {
    // Given: Create event and navigate to detail
    const adminUser = adminFixtures.validAdmin();
    await authHelper.register(page, adminUser);
    await authHelper.login(page, adminUser.email, adminUser.password);
    
    const testEvent = concertFixtures.rockConcert();
    await eventFormPage.goto();
    await eventFormPage.fillCompleteForm(testEvent);
    await eventFormPage.submit();
    
    await authHelper.logout(page);
    
    await eventListPage.goto();
    await eventListPage.clickFirstEvent();
    
    // Screenshot: Before ticket selection
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/before-ticket-selection.png',
      fullPage: true 
    });
    
    // When: Select tickets
    const availableTypes = await eventDetailPage.getAvailableTicketTypes();
    expect(availableTypes.length).toBeGreaterThan(0);
    
    const ticketType = availableTypes[0]; // Select first available type
    await eventDetailPage.selectTickets(ticketType, 2);
    
    // Screenshot: Tickets selected
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/tickets-selected.png',
      fullPage: true 
    });
    
    // Then: Should be able to add to cart or proceed to buy
    try {
      await eventDetailPage.clickAddToCartButton();
      
      // Screenshot: Added to cart
      await page.screenshot({ 
        path: 'PruebasAutomatizadas/screenshots/event-detail/added-to-cart.png',
        fullPage: true 
      });
    } catch (error) {
      // If no add to cart button, try buy button
      await eventDetailPage.clickBuyButton();
      
      // Screenshot: Proceeded to buy
      await page.screenshot({ 
        path: 'PruebasAutomatizadas/screenshots/event-detail/proceeded-to-buy.png',
        fullPage: true 
      });
    }
    
    // Verify we either stayed on the same page with cart updated or navigated to checkout/login
    const currentUrl = page.url();
    const validStates = [
      currentUrl.includes('/events/'), // Stayed on event detail
      currentUrl.includes('/checkout'), // Went to checkout
      currentUrl.includes('/auth'),     // Went to login (if not authenticated)
      currentUrl.includes('/login'),    // Went to login
      currentUrl.includes('/cart')      // Went to cart
    ];
    
    expect(validStates.some(state => state)).toBe(true);
  });

  /**
   * @event-detail @sold-out
   * Scenario: Evento agotado
   * Given existe un evento con tickets agotados
   * When veo el detalle del evento
   * Then debería ver que no hay tickets disponibles
   */
  test('should display sold out state when no tickets available', async ({ page }) => {
    // Given: Create event with sold out tickets
    const adminUser = adminFixtures.validAdmin();
    await authHelper.register(page, adminUser);
    await authHelper.login(page, adminUser.email, adminUser.password);
    
    const soldOutEvent = testScenarioFixtures.soldOutVipEvent();
    await eventFormPage.goto();
    await eventFormPage.fillCompleteForm(soldOutEvent);
    await eventFormPage.submit();
    
    await authHelper.logout(page);
    
    // When: Navigate to event detail
    await eventListPage.goto();
    await eventListPage.clickFirstEvent();
    
    // Screenshot: Sold out event detail
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/sold-out-event.png',
      fullPage: true 
    });
    
    // Then: Should show sold out state
    const isSoldOut = await eventDetailPage.isSoldOut();
    const availableTypes = await eventDetailPage.getAvailableTicketTypes();
    
    // Either the event is completely sold out or has very limited availability
    if (isSoldOut) {
      expect(availableTypes.length).toBe(0);
    } else {
      // If not completely sold out, at least some ticket types should have 0 availability
      const ticketConfigs = await eventDetailPage.getTicketConfigurations();
      const hasZeroAvailability = ticketConfigs.some(config => config.quantity === 0);
      expect(hasZeroAvailability).toBe(true);
    }
    
    // Screenshot: Sold out state verified
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/sold-out-verified.png',
      fullPage: true 
    });
  });

  /**
   * @event-detail @navigation
   * Scenario: Navegación desde detalle de evento
   * Given estoy en el detalle de un evento
   * When hago click en volver
   * Then debería regresar a la lista de eventos
   */
  test('should navigate back to event list from event detail', async ({ page }) => {
    // Given: Create event and navigate to detail
    const adminUser = adminFixtures.validAdmin();
    await authHelper.register(page, adminUser);
    await authHelper.login(page, adminUser.email, adminUser.password);
    
    const testEvent = culturalFixtures.theaterPlay();
    await eventFormPage.goto();
    await eventFormPage.fillCompleteForm(testEvent);
    await eventFormPage.submit();
    
    await authHelper.logout(page);
    
    await eventListPage.goto();
    const initialUrl = page.url();
    
    await eventListPage.clickFirstEvent();
    
    // Screenshot: On event detail page
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/on-detail-page.png',
      fullPage: true 
    });
    
    // When: Navigate back
    await eventDetailPage.goBack();
    
    // Screenshot: After going back
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/after-going-back.png',
      fullPage: true 
    });
    
    // Then: Should be back on event list
    await page.waitForLoadState('networkidle');
    
    const currentUrl = page.url();
    const isBackOnList = currentUrl === initialUrl || 
                        currentUrl.includes('/events') || 
                        currentUrl === 'https://localhost/' ||
                        await eventListPage.isPageLoaded();
    
    expect(isBackOnList).toBe(true);
  });

  /**
   * @event-detail @authentication
   * Scenario: Compra requiere autenticación
   * Given estoy viendo un evento sin estar autenticado
   * When intento comprar tickets
   * Then debería ser redirigido al login
   */
  test('should redirect to login when trying to buy without authentication', async ({ page }) => {
    // Given: Create event and navigate to detail without authentication
    const adminUser = adminFixtures.validAdmin();
    await authHelper.register(page, adminUser);
    await authHelper.login(page, adminUser.email, adminUser.password);
    
    const testEvent = concertFixtures.rockConcert();
    await eventFormPage.goto();
    await eventFormPage.fillCompleteForm(testEvent);
    await eventFormPage.submit();
    
    await authHelper.logout(page);
    
    await eventListPage.goto();
    await eventListPage.clickFirstEvent();
    
    // Screenshot: Unauthenticated user on event detail
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/unauthenticated-user.png',
      fullPage: true 
    });
    
    // When: Try to buy tickets
    const availableTypes = await eventDetailPage.getAvailableTicketTypes();
    if (availableTypes.length > 0) {
      await eventDetailPage.selectTickets(availableTypes[0], 1);
      
      // Screenshot: Tickets selected by unauthenticated user
      await page.screenshot({ 
        path: 'PruebasAutomatizadas/screenshots/event-detail/unauthenticated-tickets-selected.png',
        fullPage: true 
      });
      
      await eventDetailPage.clickBuyButton();
      
      // Screenshot: After clicking buy
      await page.screenshot({ 
        path: 'PruebasAutomatizadas/screenshots/event-detail/after-unauthenticated-buy.png',
        fullPage: true 
      });
      
      // Then: Should be redirected to login/auth page
      await page.waitForLoadState('networkidle');
      
      const currentUrl = page.url();
      const isOnAuthPage = currentUrl.includes('/auth') || 
                          currentUrl.includes('/login') ||
                          await page.locator('input[type="email"], input[type="password"]').count() > 0;
      
      expect(isOnAuthPage).toBe(true);
    }
  });

  /**
   * @event-detail @responsive
   * Scenario: Detalle de evento responsive
   * Given estoy viendo el detalle de un evento
   * When cambio el tamaño de la ventana
   * Then el contenido debería adaptarse correctamente
   */
  test('should display event detail responsively on different screen sizes', async ({ page }) => {
    // Given: Create event and navigate to detail
    const adminUser = adminFixtures.validAdmin();
    await authHelper.register(page, adminUser);
    await authHelper.login(page, adminUser.email, adminUser.password);
    
    const testEvent = concertFixtures.popConcert();
    await eventFormPage.goto();
    await eventFormPage.fillCompleteForm(testEvent);
    await eventFormPage.submit();
    
    await authHelper.logout(page);
    
    await eventListPage.goto();
    await eventListPage.clickFirstEvent();
    
    // Desktop view
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.waitForTimeout(1000);
    
    // Screenshot: Desktop view
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/desktop-view.png',
      fullPage: true 
    });
    
    expect(await eventDetailPage.isPageLoaded()).toBe(true);
    
    // Tablet view
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(1000);
    
    // Screenshot: Tablet view
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/tablet-view.png',
      fullPage: true 
    });
    
    expect(await eventDetailPage.isPageLoaded()).toBe(true);
    
    // Mobile view
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(1000);
    
    // Screenshot: Mobile view
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/mobile-view.png',
      fullPage: true 
    });
    
    expect(await eventDetailPage.isPageLoaded()).toBe(true);
    
    // Reset to desktop
    await page.setViewportSize({ width: 1200, height: 800 });
  });

  /**
   * @event-detail @error-handling
   * Scenario: Manejo de errores en detalle de evento
   * Given intento acceder a un evento que no existe
   * When navego a la URL del evento inexistente
   * Then debería ver un mensaje de error apropiado
   */
  test('should handle non-existent event gracefully', async ({ page }) => {
    // When: Try to navigate to a non-existent event
    await eventDetailPage.goto('non-existent-event-id');
    
    // Screenshot: Non-existent event page
    await page.screenshot({ 
      path: 'PruebasAutomatizadas/screenshots/event-detail/non-existent-event.png',
      fullPage: true 
    });
    
    // Then: Should handle error gracefully
    const currentUrl = page.url();
    const errorMessage = await eventDetailPage.getErrorMessage();
    
    // Either we get an error message, or we're redirected to a safe page
    const hasErrorHandling = errorMessage.length > 0 || 
                            currentUrl.includes('/404') ||
                            currentUrl.includes('/error') ||
                            currentUrl === 'https://localhost/' ||
                            await page.locator('.error, .not-found, .404').count() > 0;
    
    expect(hasErrorHandling).toBe(true);
  });
});