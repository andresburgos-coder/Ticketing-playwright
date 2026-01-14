/**
 * Property-Based Tests for Events Module
 * 
 * Feature: playwright-e2e-tests
 * Property 4: Ticket Configuration Persistence
 * Property 5: Event Creation Success
 * Validates: Requirements 4.4, 4.6
 */

import { test, expect } from '@playwright/test';
import { EventFormPage, EventFormData, TicketConfig } from '../../pages/event-form.page';
import { EventDetailPage } from '../../pages/event-detail.page';
import { EventListPage } from '../../pages/event-list.page';
import { authHelper } from '../../helpers/auth.helper';
import { 
  concertFixtures, 
  sportsFixtures, 
  culturalFixtures,
  ticketConfigurations,
  generateUniqueEventName,
  generateFutureDate
} from '../../fixtures/event.fixtures';

test.describe('Event Properties - Property-Based Tests', () => {
  let eventFormPage: EventFormPage;
  let eventDetailPage: EventDetailPage;
  let eventListPage: EventListPage;

  test.beforeEach(async ({ page }) => {
    eventFormPage = new EventFormPage(page);
    eventDetailPage = new EventDetailPage(page);
    eventListPage = new EventListPage(page);

    // Ensure we're logged in as admin for event creation
    await authHelper.loginAsAdmin(page);
  });

  test.afterEach(async ({ page }) => {
    // Clean up by logging out
    await authHelper.logout(page);
  });

  /**
   * Property 4: Ticket Configuration Persistence
   * 
   * For any valid ticket configuration (type in VIP/GENERAL/EARLY_BIRD, price >= 0, quantity >= 1),
   * when added to an event form, the configuration SHALL be saved and retrievable after event creation.
   * 
   * Validates: Requirements 4.4
   */
  test.describe('Property 4: Ticket Configuration Persistence', () => {
    // Test data: Various valid ticket configurations
    const ticketConfigTestCases = [
      {
        name: 'VIP tickets with standard pricing',
        config: ticketConfigurations.vip()
      },
      {
        name: 'General tickets with budget pricing',
        config: ticketConfigurations.budgetGeneral()
      },
      {
        name: 'Early bird tickets with promotional pricing',
        config: ticketConfigurations.earlyBird()
      },
      {
        name: 'Premium VIP tickets with high pricing',
        config: ticketConfigurations.premiumVip()
      },
      {
        name: 'Limited availability VIP tickets',
        config: ticketConfigurations.limitedVip()
      },
      {
        name: 'Custom ticket configuration - minimum values',
        config: {
          type: 'GENERAL' as const,
          price: 0.01, // Minimum price
          currency: 'USD',
          quantity: 1 // Minimum quantity
        }
      },
      {
        name: 'Custom ticket configuration - high values',
        config: {
          type: 'VIP' as const,
          price: 999.99,
          currency: 'USD',
          quantity: 9999
        }
      }
    ];

    for (const testCase of ticketConfigTestCases) {
      test(`should persist ${testCase.name}`, async ({ page }) => {
        // Given: A valid ticket configuration
        const ticketConfig = testCase.config;
        const eventData: EventFormData = {
          name: generateUniqueEventName('Property Test Event'),
          date: generateFutureDate(30),
          location: 'Test Venue',
          venueName: 'Test Venue Lima',
          ticketConfigurations: [ticketConfig]
        };

        // When: The configuration is added to an event form and submitted
        await eventFormPage.goto();
        await eventFormPage.fillCompleteForm(eventData);
        
        // Take screenshot before submission
        await page.screenshot({ 
          path: `screenshots/property-4-${testCase.name.replace(/\s+/g, '-').toLowerCase()}-form.png`,
          fullPage: true 
        });
        
        await eventFormPage.submit();

        // Wait for success confirmation
        const successMessage = await eventFormPage.getSuccessMessage();
        expect(successMessage).toContain('exitosamente');

        // Then: Navigate to event list and find the created event
        await eventListPage.goto();
        await eventListPage.waitForEventsLoaded();
        
        // Take screenshot of event list
        await page.screenshot({ 
          path: `screenshots/property-4-${testCase.name.replace(/\s+/g, '-').toLowerCase()}-list.png`,
          fullPage: true 
        });

        // Click on the created event
        await eventListPage.clickEvent(eventData.name);

        // Verify the ticket configuration is persisted correctly
        const eventInfo = await eventDetailPage.getEventInfo();
        
        // Take screenshot of event detail
        await page.screenshot({ 
          path: `screenshots/property-4-${testCase.name.replace(/\s+/g, '-').toLowerCase()}-detail.png`,
          fullPage: true 
        });

        // Verify event basic information
        expect(eventInfo.name).toBe(eventData.name);
        expect(eventInfo.location).toBe(eventData.location);
        expect(eventInfo.venueName).toBe(eventData.venueName);

        // Verify ticket configuration persistence
        expect(eventInfo.ticketConfigurations).toHaveLength(1);
        const persistedConfig = eventInfo.ticketConfigurations[0];
        
        expect(persistedConfig.type).toBe(ticketConfig.type);
        expect(persistedConfig.price).toBeCloseTo(ticketConfig.price, 2);
        expect(persistedConfig.currency).toBe(ticketConfig.currency);
        expect(persistedConfig.quantity).toBe(ticketConfig.quantity);
      });
    }

    test('should persist multiple ticket configurations', async ({ page }) => {
      // Given: Multiple valid ticket configurations
      const multipleConfigs = [
        ticketConfigurations.earlyBird(),
        ticketConfigurations.general(),
        ticketConfigurations.vip()
      ];
      
      const eventData: EventFormData = {
        name: generateUniqueEventName('Multi-Config Event'),
        date: generateFutureDate(45),
        location: 'Multi Venue',
        venueName: 'Multi Venue Lima',
        ticketConfigurations: multipleConfigs
      };

      // When: All configurations are added to an event form and submitted
      await eventFormPage.goto();
      await eventFormPage.fillCompleteForm(eventData);
      
      await page.screenshot({ 
        path: 'screenshots/property-4-multiple-configs-form.png',
        fullPage: true 
      });
      
      await eventFormPage.submit();

      // Wait for success
      const successMessage = await eventFormPage.getSuccessMessage();
      expect(successMessage).toContain('exitosamente');

      // Then: Navigate to the created event and verify all configurations
      await eventListPage.goto();
      await eventListPage.clickEvent(eventData.name);

      const eventInfo = await eventDetailPage.getEventInfo();
      
      await page.screenshot({ 
        path: 'screenshots/property-4-multiple-configs-detail.png',
        fullPage: true 
      });

      // Verify all ticket configurations are persisted
      expect(eventInfo.ticketConfigurations).toHaveLength(3);
      
      // Sort both arrays by type for comparison
      const expectedConfigs = multipleConfigs.sort((a, b) => a.type.localeCompare(b.type));
      const actualConfigs = eventInfo.ticketConfigurations.sort((a, b) => a.type.localeCompare(b.type));
      
      for (let i = 0; i < expectedConfigs.length; i++) {
        expect(actualConfigs[i].type).toBe(expectedConfigs[i].type);
        expect(actualConfigs[i].price).toBeCloseTo(expectedConfigs[i].price, 2);
        expect(actualConfigs[i].currency).toBe(expectedConfigs[i].currency);
        expect(actualConfigs[i].quantity).toBe(expectedConfigs[i].quantity);
      }
    });
  });

  /**
   * Property 5: Event Creation Success
   * 
   * For any valid event data (non-empty name, valid date, non-empty location, 
   * non-empty venueName, at least one ticket configuration), when submitted by 
   * an authenticated admin/organizer, the event SHALL be created successfully.
   * 
   * Validates: Requirements 4.6
   */
  test.describe('Property 5: Event Creation Success', () => {
    // Test data: Various valid event configurations
    const eventCreationTestCases = [
      {
        name: 'Rock concert event',
        eventData: concertFixtures.rockConcert()
      },
      {
        name: 'Pop concert with early bird',
        eventData: concertFixtures.popConcert()
      },
      {
        name: 'Jazz festival premium event',
        eventData: concertFixtures.jazzFestival()
      },
      {
        name: 'Small acoustic concert',
        eventData: concertFixtures.acousticConcert()
      },
      {
        name: 'Football match event',
        eventData: sportsFixtures.footballMatch()
      },
      {
        name: 'Basketball game event',
        eventData: sportsFixtures.basketballGame()
      },
      {
        name: 'Theater play event',
        eventData: culturalFixtures.theaterPlay()
      },
      {
        name: 'Art exhibition event',
        eventData: culturalFixtures.artExhibition()
      }
    ];

    for (const testCase of eventCreationTestCases) {
      test(`should successfully create ${testCase.name}`, async ({ page }) => {
        // Given: Valid event data with required fields and at least one ticket configuration
        const eventData = testCase.eventData;
        
        // Verify preconditions
        expect(eventData.name).toBeTruthy();
        expect(eventData.date).toBeTruthy();
        expect(eventData.location).toBeTruthy();
        expect(eventData.venueName).toBeTruthy();
        expect(eventData.ticketConfigurations.length).toBeGreaterThan(0);

        // When: The event is submitted by an authenticated admin/organizer
        await eventFormPage.goto();
        
        // Verify we have access (authenticated as admin)
        const hasAccess = await eventFormPage.hasAccess();
        expect(hasAccess).toBe(true);
        
        await eventFormPage.fillCompleteForm(eventData);
        
        // Take screenshot before submission
        await page.screenshot({ 
          path: `screenshots/property-5-${testCase.name.replace(/\s+/g, '-').toLowerCase()}-form.png`,
          fullPage: true 
        });
        
        await eventFormPage.submit();

        // Then: The event SHALL be created successfully
        const successMessage = await eventFormPage.getSuccessMessage();
        expect(successMessage).toContain('exitosamente');
        
        // Take screenshot of success
        await page.screenshot({ 
          path: `screenshots/property-5-${testCase.name.replace(/\s+/g, '-').toLowerCase()}-success.png`,
          fullPage: true 
        });

        // Verify the event appears in the event list
        await eventListPage.goto();
        await eventListPage.waitForEventsLoaded();
        
        const eventNames = await eventListPage.getEventNames();
        expect(eventNames).toContain(eventData.name);
        
        // Take screenshot of event list showing the new event
        await page.screenshot({ 
          path: `screenshots/property-5-${testCase.name.replace(/\s+/g, '-').toLowerCase()}-list.png`,
          fullPage: true 
        });

        // Verify the event detail page is accessible and contains correct information
        await eventListPage.clickEvent(eventData.name);
        
        const eventInfo = await eventDetailPage.getEventInfo();
        expect(eventInfo.name).toBe(eventData.name);
        expect(eventInfo.location).toBe(eventData.location);
        expect(eventInfo.venueName).toBe(eventData.venueName);
        expect(eventInfo.ticketConfigurations.length).toBe(eventData.ticketConfigurations.length);
        
        // Take screenshot of event detail
        await page.screenshot({ 
          path: `screenshots/property-5-${testCase.name.replace(/\s+/g, '-').toLowerCase()}-detail.png`,
          fullPage: true 
        });
      });
    }

    test('should create event with minimum valid data', async ({ page }) => {
      // Given: Event data with minimum required fields
      const minimalEventData: EventFormData = {
        name: generateUniqueEventName('Minimal Event'),
        date: generateFutureDate(7), // One week from now
        location: 'A', // Single character (minimum non-empty)
        venueName: 'B', // Single character (minimum non-empty)
        ticketConfigurations: [
          {
            type: 'GENERAL',
            price: 0.01, // Minimum price
            currency: 'USD',
            quantity: 1 // Minimum quantity
          }
        ]
      };

      // When: The minimal event is created
      await eventFormPage.goto();
      await eventFormPage.fillCompleteForm(minimalEventData);
      
      await page.screenshot({ 
        path: 'screenshots/property-5-minimal-event-form.png',
        fullPage: true 
      });
      
      await eventFormPage.submit();

      // Then: The event should be created successfully
      const successMessage = await eventFormPage.getSuccessMessage();
      expect(successMessage).toContain('exitosamente');
      
      // Verify it appears in the list
      await eventListPage.goto();
      const eventNames = await eventListPage.getEventNames();
      expect(eventNames).toContain(minimalEventData.name);
      
      await page.screenshot({ 
        path: 'screenshots/property-5-minimal-event-success.png',
        fullPage: true 
      });
    });

    test('should create event with maximum realistic data', async ({ page }) => {
      // Given: Event data with comprehensive information
      const maximalEventData: EventFormData = {
        name: generateUniqueEventName('Comprehensive Festival Internacional de Música y Arte Contemporáneo'),
        date: generateFutureDate(365), // One year from now
        location: 'Centro de Convenciones y Exposiciones Internacional de Lima Metropolitana',
        venueName: 'Complejo Cultural y Deportivo Nacional del Perú - Sede Principal',
        ticketConfigurations: [
          {
            type: 'EARLY_BIRD',
            price: 25.50,
            currency: 'USD',
            quantity: 1000
          },
          {
            type: 'GENERAL',
            price: 75.00,
            currency: 'USD',
            quantity: 5000
          },
          {
            type: 'VIP',
            price: 250.75,
            currency: 'USD',
            quantity: 500
          }
        ]
      };

      // When: The comprehensive event is created
      await eventFormPage.goto();
      await eventFormPage.fillCompleteForm(maximalEventData);
      
      await page.screenshot({ 
        path: 'screenshots/property-5-maximal-event-form.png',
        fullPage: true 
      });
      
      await eventFormPage.submit();

      // Then: The event should be created successfully
      const successMessage = await eventFormPage.getSuccessMessage();
      expect(successMessage).toContain('exitosamente');
      
      // Verify comprehensive data is preserved
      await eventListPage.goto();
      await eventListPage.clickEvent(maximalEventData.name);
      
      const eventInfo = await eventDetailPage.getEventInfo();
      expect(eventInfo.name).toBe(maximalEventData.name);
      expect(eventInfo.location).toBe(maximalEventData.location);
      expect(eventInfo.venueName).toBe(maximalEventData.venueName);
      expect(eventInfo.ticketConfigurations).toHaveLength(3);
      
      await page.screenshot({ 
        path: 'screenshots/property-5-maximal-event-detail.png',
        fullPage: true 
      });
    });

    test('should create events with different date ranges', async ({ page }) => {
      // Test events with various future dates
      const dateTestCases = [
        { name: 'Tomorrow Event', days: 1 },
        { name: 'Next Week Event', days: 7 },
        { name: 'Next Month Event', days: 30 },
        { name: 'Next Quarter Event', days: 90 },
        { name: 'Next Year Event', days: 365 }
      ];

      for (const dateCase of dateTestCases) {
        const eventData: EventFormData = {
          name: generateUniqueEventName(dateCase.name),
          date: generateFutureDate(dateCase.days),
          location: 'Date Test Venue',
          venueName: 'Date Test Venue Lima',
          ticketConfigurations: [ticketConfigurations.general()]
        };

        // Create the event
        await eventFormPage.goto();
        await eventFormPage.fillCompleteForm(eventData);
        await eventFormPage.submit();

        // Verify success
        const successMessage = await eventFormPage.getSuccessMessage();
        expect(successMessage).toContain('exitosamente');

        // Verify it appears in the list
        await eventListPage.goto();
        const eventNames = await eventListPage.getEventNames();
        expect(eventNames).toContain(eventData.name);
      }

      // Take final screenshot showing all date-based events
      await page.screenshot({ 
        path: 'screenshots/property-5-date-range-events.png',
        fullPage: true 
      });
    });
  });
});