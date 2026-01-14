/**
 * Global type definitions for Playwright E2E tests
 * These types are available in both Node.js and browser contexts
 */

// Browser context types (for page.evaluate, page.addInitScript, etc.)
declare global {
  interface Window {
    testWebSocket?: WebSocket;
    testWebSocketMessages?: any[];
    testWebSocketConnected?: boolean;
  }
}

// Export empty object to make this a module
export {};