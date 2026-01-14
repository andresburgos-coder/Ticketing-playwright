import { FullConfig } from '@playwright/test';

/**
 * Global teardown that runs after all tests
 * This is where you can clean up test data, close connections, etc.
 */
async function globalTeardown(config: FullConfig) {
  console.log('🧹 Starting global teardown for E2E tests...');
  
  // Here you can add any global cleanup logic such as:
  // - Database cleanup
  // - Temporary file removal
  // - External service cleanup
  // - Connection closing
  
  console.log('✅ Global teardown completed successfully');
}

export default globalTeardown;