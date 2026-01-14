const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ 
    headless: false,
    args: ['--ignore-certificate-errors', '--ignore-ssl-errors']
  });
  const context = await browser.newContext({ 
    ignoreHTTPSErrors: true 
  });
  const page = await context.newPage();
  
  try {
    console.log('Navigating to https://localhost/auth...');
    await page.goto('https://localhost/auth', { timeout: 30000 });
    await page.waitForLoadState('networkidle');
    
    console.log('Current URL:', page.url());
    
    // Click Register tab
    console.log('Clicking Register tab...');
    await page.click('button:has-text("Register")');
    await page.waitForTimeout(1000);
    
    // Take screenshot
    await page.screenshot({ path: 'debug-register-form.png' });
    
    // Fill form step by step and check validation
    console.log('Filling firstName...');
    await page.fill('input[id="firstName"]', 'Test');
    await page.waitForTimeout(500);
    
    console.log('Filling lastName...');
    await page.fill('input[id="lastName"]', 'User');
    await page.waitForTimeout(500);
    
    console.log('Filling email...');
    await page.fill('input[id="register-email"]', 'test@example.com');
    await page.waitForTimeout(500);
    
    console.log('Filling password...');
    await page.fill('input[id="register-password"]', 'TestPass123');
    await page.waitForTimeout(500);
    
    console.log('Filling confirm password...');
    await page.fill('input[id="confirmPassword"]', 'TestPass123');
    await page.waitForTimeout(500);
    
    console.log('Checking terms...');
    await page.check('input[id="terms"]');
    await page.waitForTimeout(1000);
    
    // Check form validation state
    const formState = await page.evaluate(() => {
      const form = document.querySelector('form:last-of-type');
      const submitBtn = form?.querySelector('button[type="submit"]');
      
      const inputs = Array.from(form?.querySelectorAll('input') || []).map(input => ({
        id: input.id,
        name: input.name,
        type: input.type,
        value: input.value,
        valid: input.validity.valid,
        validationMessage: input.validationMessage,
        required: input.required,
        checked: input.checked
      }));
      
      return {
        formValid: form?.checkValidity(),
        submitButtonDisabled: submitBtn?.disabled,
        inputs: inputs,
        formErrors: form?.querySelectorAll('.text-red-600, .text-red-400').length
      };
    });
    
    console.log('Form validation state:', JSON.stringify(formState, null, 2));
    
    await page.screenshot({ path: 'debug-form-filled.png' });
    
    // Try to click submit button
    const submitButton = page.locator('form button[type="submit"]').last();
    const isEnabled = await submitButton.isEnabled();
    console.log('Submit button enabled:', isEnabled);
    
    if (isEnabled) {
      console.log('Clicking submit button...');
      await submitButton.click();
      await page.waitForTimeout(3000);
      await page.screenshot({ path: 'debug-after-submit.png' });
    } else {
      console.log('Submit button is disabled, cannot proceed');
    }
    
  } catch (error) {
    console.error('Error:', error);
    await page.screenshot({ path: 'debug-error.png' });
  }
  
  await browser.close();
})();