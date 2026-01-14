/**
 * Feature: Autenticación de Usuario
 * Como un usuario registrado
 * Quiero poder iniciar sesión
 * Para acceder a mis funcionalidades de compra
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4
 */

import { test, expect, Page } from '@playwright/test';
import { LoginPage } from '../../pages/login.page';
import { RegisterPage } from '../../pages/register.page';
import { authHelper } from '../../helpers/auth.helper';
import { 
  buyerFixtures, 
  existingUserCredentials,
  generateUniqueEmail,
  getCredentials 
} from '../../fixtures/user.fixtures';

test.describe('Autenticación de Usuario', () => {
  let loginPage: LoginPage;
  let registerPage: RegisterPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    registerPage = new RegisterPage(page);
    
    // Ensure user is logged out before each test
    await authHelper.ensureLoggedOut(page);
  });

  /**
   * @smoke @login @happy-path
   * Scenario: Login exitoso con credenciales válidas
   * Given estoy en la página de login "/login"
   * And existe un usuario con credenciales válidas
   * When ingreso credenciales válidas
   * And hago click en "Iniciar Sesión"
   * Then debería ser redirigido a la página principal
   * And debería ver indicadores de usuario autenticado
   * And el token JWT debería estar almacenado
   */
  test('should login successfully with valid credentials', async ({ page }) => {
    // Given: Create a user first
    const userData = buyerFixtures.validBuyer();
    
    // Register the user first
    await registerPage.goto();
    await registerPage.register(userData);
    
    // Logout to test login
    await authHelper.logout(page);
    
    // Navigate to login page
    await loginPage.goto();
    await page.screenshot({ path: 'screenshots/login/step-1-navigation.png' });
    
    // Verify login form is visible
    const isFormVisible = await loginPage.isLoginFormVisible();
    expect(isFormVisible).toBe(true);
    
    // When: Login with valid credentials
    const credentials = getCredentials(userData);
    await loginPage.login(credentials.email, credentials.password);
    await page.screenshot({ path: 'screenshots/login/step-2-credentials-entered.png' });
    
    // Then: Verify successful login
    const isRedirected = await loginPage.isRedirectedAfterLogin();
    expect(isRedirected).toBe(true);
    
    // Verify user is authenticated
    const isAuthenticated = await authHelper.isAuthenticated(page);
    expect(isAuthenticated).toBe(true);
    
    // Verify JWT token is stored
    const token = await authHelper.getAuthToken(page);
    expect(token).toBeTruthy();
    
    await page.screenshot({ path: 'screenshots/login/step-3-login-success.png' });
  });

  /**
   * @login @negative
   * Scenario: Login fallido con credenciales inválidas
   * Given estoy en la página de login "/login"
   * When ingreso credenciales incorrectas
   * And hago click en "Iniciar Sesión"
   * Then debería ver el mensaje "Credenciales inválidas" o similar
   * And debería permanecer en la página de login
   */
  test('should fail login with invalid credentials', async ({ page }) => {
    // Given: Navigate to login page
    await loginPage.goto();
    await page.screenshot({ path: 'screenshots/login/invalid-step-1-navigation.png' });
    
    // When: Login with invalid credentials
    const invalidCredentials = {
      email: 'nonexistent@example.com',
      password: 'WrongPassword123'
    };
    
    await loginPage.login(invalidCredentials.email, invalidCredentials.password);
    await page.screenshot({ path: 'screenshots/login/invalid-step-2-credentials-entered.png' });
    
    // Then: Verify error message is shown
    const errorMessage = await loginPage.getErrorMessage();
    expect(errorMessage.toLowerCase()).toMatch(/invalid|incorrect|wrong|credencial|error/);
    
    // Verify we remain on login page
    expect(page.url()).toContain('/auth');
    
    // Verify user is NOT authenticated
    const isAuthenticated = await authHelper.isAuthenticated(page);
    expect(isAuthenticated).toBe(false);
    
    await page.screenshot({ path: 'screenshots/login/invalid-step-3-error-shown.png' });
  });

  /**
   * @login @negative
   * Scenario: Login fallido con email inexistente
   * Given estoy en la página de login
   * When ingreso un email que no existe en el sistema
   * Then debería ver un mensaje de error apropiado
   */
  test('should fail login with non-existent email', async ({ page }) => {
    // Given: Navigate to login page
    await loginPage.goto();
    await page.screenshot({ path: 'screenshots/login/nonexistent-step-1-navigation.png' });
    
    // When: Login with non-existent email
    const nonExistentCredentials = {
      email: generateUniqueEmail('nonexistent'),
      password: 'SomePassword123'
    };
    
    await loginPage.login(nonExistentCredentials.email, nonExistentCredentials.password);
    await page.screenshot({ path: 'screenshots/login/nonexistent-step-2-credentials-entered.png' });
    
    // Then: Verify error message is shown
    const errorMessage = await loginPage.getErrorMessage();
    expect(errorMessage.length).toBeGreaterThan(0);
    
    // Verify we remain on login page
    expect(page.url()).toContain('/auth');
    
    // Verify user is NOT authenticated
    const isAuthenticated = await authHelper.isAuthenticated(page);
    expect(isAuthenticated).toBe(false);
    
    await page.screenshot({ path: 'screenshots/login/nonexistent-step-3-error-shown.png' });
  });

  /**
   * @login @negative
   * Scenario: Login fallido con password incorrecto
   * Given existe un usuario registrado
   * And estoy en la página de login
   * When ingreso el email correcto pero password incorrecto
   * Then debería ver un mensaje de error
   */
  test('should fail login with correct email but wrong password', async ({ page }) => {
    // Given: Create a user first
    const userData = buyerFixtures.validBuyer();
    await registerPage.goto();
    await registerPage.register(userData);
    await authHelper.logout(page);
    
    // Navigate to login page
    await loginPage.goto();
    await page.screenshot({ path: 'screenshots/login/wrong-password-step-1-navigation.png' });
    
    // When: Login with correct email but wrong password
    await loginPage.login(userData.email, 'WrongPassword123');
    await page.screenshot({ path: 'screenshots/login/wrong-password-step-2-credentials-entered.png' });
    
    // Then: Verify error message is shown
    const errorMessage = await loginPage.getErrorMessage();
    expect(errorMessage.length).toBeGreaterThan(0);
    
    // Verify we remain on login page
    expect(page.url()).toContain('/auth');
    
    // Verify user is NOT authenticated
    const isAuthenticated = await authHelper.isAuthenticated(page);
    expect(isAuthenticated).toBe(false);
    
    await page.screenshot({ path: 'screenshots/login/wrong-password-step-3-error-shown.png' });
  });

  /**
   * @logout
   * Scenario: Cierre de sesión exitoso
   * Given estoy autenticado como usuario
   * When hago click en "Cerrar Sesión"
   * Then debería ser redirigido a la página de login
   * And el token JWT debería ser eliminado
   */
  test('should logout successfully', async ({ page }) => {
    // Given: Login first
    const userData = buyerFixtures.validBuyer();
    await registerPage.goto();
    await registerPage.register(userData);
    
    // Verify we're logged in
    let isAuthenticated = await authHelper.isAuthenticated(page);
    expect(isAuthenticated).toBe(true);
    
    await page.screenshot({ path: 'screenshots/login/logout-step-1-logged-in.png' });
    
    // When: Logout
    await authHelper.logout(page);
    await page.screenshot({ path: 'screenshots/login/logout-step-2-logout-clicked.png' });
    
    // Then: Verify logout was successful
    isAuthenticated = await authHelper.isAuthenticated(page);
    expect(isAuthenticated).toBe(false);
    
    // Verify token is removed
    const token = await authHelper.getAuthToken(page);
    expect(token).toBeFalsy();
    
    // Verify we're redirected to login or home page
    const currentUrl = page.url();
    expect(currentUrl).toMatch(/\/(login|$)/);
    
    await page.screenshot({ path: 'screenshots/login/logout-step-3-logged-out.png' });
  });

  /**
   * @navigation
   * Scenario: Navegación a página de registro desde login
   * Given estoy en la página de login
   * When hago click en el enlace "Registrarse"
   * Then debería ser redirigido a la página de registro
   */
  test('should navigate to registration page from login', async ({ page }) => {
    // Given: Navigate to login page
    await loginPage.goto();
    await page.screenshot({ path: 'screenshots/login/navigation-step-1-on-login.png' });
    
    // When: Click register link
    await loginPage.clickRegisterLink();
    await page.screenshot({ path: 'screenshots/login/navigation-step-2-clicked-register-link.png' });
    
    // Then: Verify we're on registration page (still /auth but register form is visible)
    expect(page.url()).toContain('/auth');
    
    const isRegisterFormVisible = await registerPage.isRegistrationFormVisible();
    expect(isRegisterFormVisible).toBe(true);
    
    await page.screenshot({ path: 'screenshots/login/navigation-step-3-on-register-page.png' });
  });

  /**
   * @validation @edge-case
   * Scenario: Login con campos vacíos
   * Given estoy en la página de login
   * When intento hacer login sin llenar los campos
   * Then debería ver errores de validación o el botón debería estar deshabilitado
   */
  test('should handle empty login fields', async ({ page }) => {
    // Given: Navigate to login page
    await loginPage.goto();
    await page.screenshot({ path: 'screenshots/login/empty-fields-step-1-navigation.png' });
    
    // When: Try to login with empty fields
    await loginPage.login('', '');
    await page.screenshot({ path: 'screenshots/login/empty-fields-step-2-empty-submitted.png' });
    
    // Then: Should either show validation error or remain on login page
    const currentUrl = page.url();
    expect(currentUrl).toContain('/auth');
    
    // Verify user is NOT authenticated
    const isAuthenticated = await authHelper.isAuthenticated(page);
    expect(isAuthenticated).toBe(false);
    
    await page.screenshot({ path: 'screenshots/login/empty-fields-step-3-validation-handled.png' });
  });

  /**
   * @security @edge-case
   * Scenario: Login con caracteres especiales
   * Given estoy en la página de login
   * When ingreso caracteres especiales en los campos
   * Then el sistema debería manejarlos apropiadamente sin errores
   */
  test('should handle special characters in login fields', async ({ page }) => {
    // Given: Navigate to login page
    await loginPage.goto();
    await page.screenshot({ path: 'screenshots/login/special-chars-step-1-navigation.png' });
    
    // When: Try to login with special characters
    const specialCredentials = {
      email: 'test@example.com\'; DROP TABLE users; --',
      password: '<script>alert("xss")</script>'
    };
    
    await loginPage.login(specialCredentials.email, specialCredentials.password);
    await page.screenshot({ path: 'screenshots/login/special-chars-step-2-special-chars-entered.png' });
    
    // Then: Should handle gracefully without breaking
    const currentUrl = page.url();
    expect(currentUrl).toContain('/auth');
    
    // Verify user is NOT authenticated
    const isAuthenticated = await authHelper.isAuthenticated(page);
    expect(isAuthenticated).toBe(false);
    
    // Verify no JavaScript was executed (page should still be functional)
    const isFormVisible = await loginPage.isLoginFormVisible();
    expect(isFormVisible).toBe(true);
    
    await page.screenshot({ path: 'screenshots/login/special-chars-step-3-handled-safely.png' });
  });

  /**
   * @accessibility
   * Scenario: Verificación de accesibilidad del formulario de login
   * Given estoy en la página de login
   * Then el formulario debería ser accesible y funcional
   */
  test('should have accessible login form', async ({ page }) => {
    // Given: Navigate to login page
    await loginPage.goto();
    await page.screenshot({ path: 'screenshots/login/accessibility-step-1-navigation.png' });
    
    // Verify form elements are accessible
    const isFormVisible = await loginPage.isLoginFormVisible();
    expect(isFormVisible).toBe(true);
    
    // Verify form fields can receive focus and input
    await loginPage.emailInput.focus();
    await loginPage.emailInput.fill('test@example.com');
    const emailValue = await loginPage.emailInput.inputValue();
    expect(emailValue).toBe('test@example.com');
    
    await loginPage.passwordInput.focus();
    await loginPage.passwordInput.fill('testpassword');
    const passwordValue = await loginPage.passwordInput.inputValue();
    expect(passwordValue).toBe('testpassword');
    
    // Verify submit button is accessible
    const isSubmitEnabled = await loginPage.submitButton.isEnabled();
    expect(isSubmitEnabled).toBe(true);
    
    await page.screenshot({ path: 'screenshots/login/accessibility-step-2-form-accessible.png' });
  });

  /**
   * @performance @edge-case
   * Scenario: Login con múltiples intentos fallidos
   * Given estoy en la página de login
   * When realizo múltiples intentos de login fallidos
   * Then el sistema debería manejarlos apropiadamente
   */
  test('should handle multiple failed login attempts', async ({ page }) => {
    // Given: Navigate to login page
    await loginPage.goto();
    await page.screenshot({ path: 'screenshots/login/multiple-attempts-step-1-navigation.png' });
    
    const invalidCredentials = {
      email: 'test@example.com',
      password: 'wrongpassword'
    };
    
    // When: Make multiple failed login attempts
    for (let i = 1; i <= 3; i++) {
      await loginPage.login(invalidCredentials.email, invalidCredentials.password);
      
      // Verify error is shown
      const errorMessage = await loginPage.getErrorMessage();
      expect(errorMessage.length).toBeGreaterThan(0);
      
      // Verify we remain on login page
      expect(page.url()).toContain('/auth');
      
      await page.screenshot({ path: `screenshots/login/multiple-attempts-step-${i + 1}-attempt-${i}.png` });
    }
    
    // Then: Form should still be functional after multiple attempts
    const isFormVisible = await loginPage.isLoginFormVisible();
    expect(isFormVisible).toBe(true);
    
    // Verify user is still NOT authenticated
    const isAuthenticated = await authHelper.isAuthenticated(page);
    expect(isAuthenticated).toBe(false);
    
    await page.screenshot({ path: 'screenshots/login/multiple-attempts-step-5-still-functional.png' });
  });
});