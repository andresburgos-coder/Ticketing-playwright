/**
 * WebSocket Helper for E2E Testing
 * Provides WebSocket connection management for real-time availability updates
 */

import { Page } from '@playwright/test';

export interface AvailabilityUpdate {
  eventId: string;
  ticketType: string;
  newAvailability: number;
  timestamp: string;
}

export interface WebSocketMessage {
  type: string;
  data: any;
  timestamp: string;
}

export interface WebSocketHelper {
  connect(eventId: string): Promise<void>;
  disconnect(): Promise<void>;
  waitForAvailabilityUpdate(timeout?: number): Promise<AvailabilityUpdate>;
  onMessage(callback: (message: WebSocketMessage) => void): void;
  sendMessage(message: any): Promise<void>;
  isConnected(): boolean;
}

/**
 * WebSocket helper implementation
 */
export class WebSocketHelperImpl implements WebSocketHelper {
  private page: Page;
  private wsUrl: string;
  private eventId: string | null = null;
  private connected: boolean = false;
  private messageCallbacks: ((message: WebSocketMessage) => void)[] = [];
  private availabilityUpdatePromise: Promise<AvailabilityUpdate> | null = null;
  private availabilityUpdateResolve: ((update: AvailabilityUpdate) => void) | null = null;

  constructor(page: Page, wsUrl: string = 'wss://localhost/socket.io') {
    this.page = page;
    this.wsUrl = wsUrl;
  }

  /**
   * Connects to WebSocket for a specific event
   * @param eventId Event ID to subscribe to
   */
  async connect(eventId: string): Promise<void> {
    this.eventId = eventId;

    // Inject WebSocket client code into the page
    await this.page.addInitScript(() => {
      // Store WebSocket instance globally for access from helper
      (window as any).testWebSocket = null;
      (window as any).testWebSocketMessages = [];
      (window as any).testWebSocketConnected = false;
    });

    // Create WebSocket connection in the browser context
    await this.page.evaluate(({ wsUrl, eventId }) => {
      const ws = new WebSocket(`${wsUrl}/ticket-availability`);
      (window as any).testWebSocket = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        (window as any).testWebSocketConnected = true;
        
        // Subscribe to event updates
        ws.send(JSON.stringify({
          type: 'subscribe',
          eventId: eventId
        }));
      };

      ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        (window as any).testWebSocketMessages.push({
          ...message,
          timestamp: new Date().toISOString()
        });
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        (window as any).testWebSocketConnected = false;
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        (window as any).testWebSocketConnected = false;
      };
    }, { wsUrl: this.wsUrl, eventId });

    // Wait for connection to be established
    await this.page.waitForFunction(() => (window as any).testWebSocketConnected === true, {
      timeout: 10000
    });

    this.connected = true;

    // Start message polling
    this.startMessagePolling();
  }

  /**
   * Disconnects from WebSocket
   */
  async disconnect(): Promise<void> {
    if (!this.connected) return;

    await this.page.evaluate(() => {
      const ws = (window as any).testWebSocket;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
      (window as any).testWebSocket = null;
      (window as any).testWebSocketMessages = [];
      (window as any).testWebSocketConnected = false;
    });

    this.connected = false;
    this.eventId = null;
    this.messageCallbacks = [];
    this.availabilityUpdatePromise = null;
    this.availabilityUpdateResolve = null;
  }

  /**
   * Waits for availability update message
   * @param timeout Timeout in milliseconds
   * @returns Availability update
   */
  async waitForAvailabilityUpdate(timeout: number = 15000): Promise<AvailabilityUpdate> {
    if (!this.connected) {
      throw new Error('WebSocket not connected');
    }

    // Create promise if not already waiting
    if (!this.availabilityUpdatePromise) {
      this.availabilityUpdatePromise = new Promise<AvailabilityUpdate>((resolve, reject) => {
        this.availabilityUpdateResolve = resolve;
        
        // Set timeout
        setTimeout(() => {
          if (this.availabilityUpdateResolve === resolve) {
            this.availabilityUpdatePromise = null;
            this.availabilityUpdateResolve = null;
            reject(new Error(`No availability update received within ${timeout}ms`));
          }
        }, timeout);
      });
    }

    return this.availabilityUpdatePromise;
  }

  /**
   * Registers callback for WebSocket messages
   * @param callback Message callback function
   */
  onMessage(callback: (message: WebSocketMessage) => void): void {
    this.messageCallbacks.push(callback);
  }

  /**
   * Sends message through WebSocket
   * @param message Message to send
   */
  async sendMessage(message: any): Promise<void> {
    if (!this.connected) {
      throw new Error('WebSocket not connected');
    }

    await this.page.evaluate((msg) => {
      const ws = (window as any).testWebSocket;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(msg));
      } else {
        throw new Error('WebSocket not ready for sending messages');
      }
    }, message);
  }

  /**
   * Checks if WebSocket is connected
   * @returns Connection status
   */
  isConnected(): boolean {
    return this.connected;
  }

  /**
   * Gets all received messages
   * @returns Array of messages
   */
  async getMessages(): Promise<WebSocketMessage[]> {
    if (!this.connected) return [];

    return await this.page.evaluate(() => {
      return (window as any).testWebSocketMessages || [];
    });
  }

  /**
   * Clears message history
   */
  async clearMessages(): Promise<void> {
    if (!this.connected) return;

    await this.page.evaluate(() => {
      (window as any).testWebSocketMessages = [];
    });
  }

  /**
   * Waits for specific message type
   * @param messageType Type of message to wait for
   * @param timeout Timeout in milliseconds
   * @returns Message data
   */
  async waitForMessageType(messageType: string, timeout: number = 10000): Promise<any> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const messages = await this.getMessages();
      const targetMessage = messages.find(msg => msg.type === messageType);
      
      if (targetMessage) {
        return targetMessage.data;
      }

      await this.page.waitForTimeout(100);
    }

    throw new Error(`No message of type '${messageType}' received within ${timeout}ms`);
  }

  /**
   * Waits for connection to be ready
   * @param timeout Timeout in milliseconds
   */
  async waitForConnection(timeout: number = 10000): Promise<void> {
    await this.page.waitForFunction(() => (window as any).testWebSocketConnected === true, {
      timeout
    });
    this.connected = true;
  }

  /**
   * Simulates availability change (for testing)
   * @param ticketType Ticket type
   * @param newAvailability New availability count
   */
  async simulateAvailabilityChange(ticketType: string, newAvailability: number): Promise<void> {
    if (!this.eventId) {
      throw new Error('No event ID set');
    }

    await this.sendMessage({
      type: 'availability_update',
      eventId: this.eventId,
      ticketType,
      newAvailability,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Subscribes to specific event updates
   * @param eventId Event ID to subscribe to
   */
  async subscribeToEvent(eventId: string): Promise<void> {
    await this.sendMessage({
      type: 'subscribe',
      eventId
    });
  }

  /**
   * Unsubscribes from event updates
   * @param eventId Event ID to unsubscribe from
   */
  async unsubscribeFromEvent(eventId: string): Promise<void> {
    await this.sendMessage({
      type: 'unsubscribe',
      eventId
    });
  }

  /**
   * Starts polling for messages and processing them
   */
  private async startMessagePolling(): Promise<void> {
    if (!this.connected) return;

    // Poll for new messages every 100ms
    const pollMessages = async () => {
      if (!this.connected) return;

      try {
        const messages = await this.getMessages();
        
        // Process new messages
        for (const message of messages) {
          this.processMessage(message);
        }

        // Continue polling
        setTimeout(pollMessages, 100);
      } catch (error) {
        console.error('Error polling WebSocket messages:', error);
        // Continue polling even on error
        setTimeout(pollMessages, 500);
      }
    };

    pollMessages();
  }

  /**
   * Processes incoming WebSocket message
   * @param message WebSocket message
   */
  private processMessage(message: WebSocketMessage): void {
    // Call registered callbacks
    this.messageCallbacks.forEach(callback => {
      try {
        callback(message);
      } catch (error) {
        console.error('Error in message callback:', error);
      }
    });

    // Handle availability updates
    if (message.type === 'availability_update' && this.availabilityUpdateResolve) {
      const update: AvailabilityUpdate = {
        eventId: message.data.eventId,
        ticketType: message.data.ticketType,
        newAvailability: message.data.newAvailability,
        timestamp: message.timestamp
      };

      this.availabilityUpdateResolve(update);
      this.availabilityUpdatePromise = null;
      this.availabilityUpdateResolve = null;
    }
  }

  /**
   * Gets connection state
   * @returns WebSocket ready state
   */
  async getConnectionState(): Promise<number> {
    if (!this.connected) return WebSocket.CLOSED;

    return await this.page.evaluate(() => {
      const ws = (window as any).testWebSocket;
      return ws ? ws.readyState : WebSocket.CLOSED;
    });
  }

  /**
   * Waits for WebSocket to be in specific state
   * @param state Target WebSocket state
   * @param timeout Timeout in milliseconds
   */
  async waitForState(state: number, timeout: number = 5000): Promise<void> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const currentState = await this.getConnectionState();
      if (currentState === state) {
        return;
      }
      await this.page.waitForTimeout(100);
    }

    throw new Error(`WebSocket did not reach state ${state} within ${timeout}ms`);
  }
}

/**
 * Factory function to create WebSocket helper
 */
export function createWebSocketHelper(page: Page, wsUrl?: string): WebSocketHelper {
  return new WebSocketHelperImpl(page, wsUrl);
}

/**
 * WebSocket connection manager for multiple events
 */
export class WebSocketManager {
  private helpers: Map<string, WebSocketHelper> = new Map();
  private page: Page;
  private wsUrl: string;

  constructor(page: Page, wsUrl: string = 'wss://localhost/socket.io') {
    this.page = page;
    this.wsUrl = wsUrl;
  }

  /**
   * Gets or creates WebSocket helper for event
   * @param eventId Event ID
   * @returns WebSocket helper
   */
  async getHelper(eventId: string): Promise<WebSocketHelper> {
    if (!this.helpers.has(eventId)) {
      const helper = createWebSocketHelper(this.page, this.wsUrl);
      await helper.connect(eventId);
      this.helpers.set(eventId, helper);
    }

    return this.helpers.get(eventId)!;
  }

  /**
   * Disconnects all WebSocket helpers
   */
  async disconnectAll(): Promise<void> {
    const disconnectPromises = Array.from(this.helpers.values()).map(helper => 
      helper.disconnect()
    );
    
    await Promise.all(disconnectPromises);
    this.helpers.clear();
  }

  /**
   * Disconnects specific event helper
   * @param eventId Event ID
   */
  async disconnect(eventId: string): Promise<void> {
    const helper = this.helpers.get(eventId);
    if (helper) {
      await helper.disconnect();
      this.helpers.delete(eventId);
    }
  }
}