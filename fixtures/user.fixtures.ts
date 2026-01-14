/**
 * User fixtures for E2E testing
 * Provides predefined user data for different roles and unique email generation
 */

export interface UserRegistrationData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface UserCredentials {
  email: string;
  password: string;
}

/**
 * Generates a unique email using timestamp to avoid conflicts
 */
export function generateUniqueEmail(prefix: string = 'test'): string {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  return `${prefix}.${timestamp}.${randomSuffix}@example.com`;
}

/**
 * Buyer user fixtures
 */
export const buyerFixtures = {
  /**
   * Valid buyer user data for registration
   */
  validBuyer: (): UserRegistrationData => ({
    email: generateUniqueEmail('buyer'),
    password: 'BuyerPass123',
    firstName: 'Juan',
    lastName: 'Pérez'
  }),

  /**
   * Alternative buyer for multi-user scenarios
   */
  alternateBuyer: (): UserRegistrationData => ({
    email: generateUniqueEmail('buyer2'),
    password: 'BuyerPass456',
    firstName: 'María',
    lastName: 'González'
  }),

  /**
   * Buyer with edge case data
   */
  edgeCaseBuyer: (): UserRegistrationData => ({
    email: generateUniqueEmail('edge.buyer'),
    password: 'EdgeCase123',
    firstName: 'José María',
    lastName: 'Fernández-López'
  })
};

/**
 * Admin user fixtures
 */
export const adminFixtures = {
  /**
   * Valid admin user data
   */
  validAdmin: (): UserRegistrationData => ({
    email: generateUniqueEmail('admin'),
    password: 'AdminPass123',
    firstName: 'Carlos',
    lastName: 'Administrador'
  }),

  /**
   * Super admin for high-privilege operations
   */
  superAdmin: (): UserRegistrationData => ({
    email: generateUniqueEmail('superadmin'),
    password: 'SuperAdmin123',
    firstName: 'Ana',
    lastName: 'SuperAdmin'
  })
};

/**
 * Organizer user fixtures
 */
export const organizerFixtures = {
  /**
   * Valid organizer user data
   */
  validOrganizer: (): UserRegistrationData => ({
    email: generateUniqueEmail('organizer'),
    password: 'OrganizerPass123',
    firstName: 'Roberto',
    lastName: 'Organizador'
  }),

  /**
   * Event organizer for specific event types
   */
  eventOrganizer: (): UserRegistrationData => ({
    email: generateUniqueEmail('event.org'),
    password: 'EventOrg123',
    firstName: 'Laura',
    lastName: 'Eventos'
  })
};

/**
 * Invalid user data for negative testing
 */
export const invalidUserFixtures = {
  /**
   * User with invalid email format
   */
  invalidEmail: (): UserRegistrationData => ({
    email: 'invalid-email-format',
    password: 'ValidPass123',
    firstName: 'Invalid',
    lastName: 'Email'
  }),

  /**
   * User with short password (less than 6 characters)
   */
  shortPassword: (): UserRegistrationData => ({
    email: generateUniqueEmail('short'),
    password: '12345',
    firstName: 'Short',
    lastName: 'Password'
  }),

  /**
   * User with empty required fields
   */
  emptyFields: (): UserRegistrationData => ({
    email: '',
    password: '',
    firstName: '',
    lastName: ''
  }),

  /**
   * User with only whitespace in fields
   */
  whitespaceFields: (): UserRegistrationData => ({
    email: '   ',
    password: '   ',
    firstName: '   ',
    lastName: '   '
  })
};

/**
 * Pre-existing user credentials for login tests
 * Note: These should be created in test setup
 */
export const existingUserCredentials = {
  buyer: {
    email: 'existing.buyer@test.com',
    password: 'ExistingBuyer123'
  },
  admin: {
    email: 'admin@ticketapp.compass',
    password: 'admin123'
  },
  organizer: {
    email: 'existing.organizer@test.com',
    password: 'ExistingOrg123'
  }
};

/**
 * Utility function to get user credentials from registration data
 */
export function getCredentials(userData: UserRegistrationData): UserCredentials {
  return {
    email: userData.email,
    password: userData.password
  };
}

/**
 * Batch user creation for load testing scenarios
 */
export function generateBatchUsers(count: number, role: 'buyer' | 'admin' | 'organizer' = 'buyer'): UserRegistrationData[] {
  const users: UserRegistrationData[] = [];
  
  for (let i = 0; i < count; i++) {
    const baseEmail = `${role}${i}`;
    users.push({
      email: generateUniqueEmail(baseEmail),
      password: `${role.charAt(0).toUpperCase() + role.slice(1)}Pass123`,
      firstName: `${role.charAt(0).toUpperCase() + role.slice(1)}${i}`,
      lastName: `Test${i}`
    });
  }
  
  return users;
}