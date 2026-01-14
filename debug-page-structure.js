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
    console.log('Navigating to https://localhost...');
    await page.goto('https://localhost', { timeout: 30000 });
    await page.waitForLoadState('networkidle');
    
    console.log('Current URL:', page.url());
    console.log('Page title:', await page.title());
    
    // Take screenshot
    await page.screenshot({ path: 'debug-homepage.png' });
    
    // Try to navigate to register
    console.log('Navigating to /register...');
    await page.goto('https://localhost/register', { timeout: 30000 });
    await page.waitForLoadState('networkidle');
    
    console.log('Register page URL:', page.url());
    await page.screenshot({ path: 'debug-register.png' });
    
    // Get page structure
    const pageStructure = await page.evaluate(() => {
      const forms = Array.from(document.querySelectorAll('form')).map(form => ({
        action: form.action,
        method: form.method,
        inputs: Array.from(form.querySelectorAll('input')).map(input => ({
          type: input.type,
          name: input.name,
          id: input.id,
          placeholder: input.placeholder
        })),
        buttons: Array.from(form.querySelectorAll('button')).map(button => ({
          type: button.type,
          textContent: button.textContent?.trim(),
          disabled: button.disabled
        }))
      }));
      
      return {
        url: window.location.href,
        title: document.title,
        forms: forms,
        allInputs: Array.from(document.querySelectorAll('input')).map(input => ({
          type: input.type,
          name: input.name,
          id: input.id,
          placeholder: input.placeholder,
          visible: input.offsetParent !== null
        })),
        allButtons: Array.from(document.querySelectorAll('button')).map(button => ({
          type: button.type,
          textContent: button.textContent?.trim(),
          disabled: button.disabled,
          visible: button.offsetParent !== null
        }))
      };
    });
    
    console.log('Page structure:', JSON.stringify(pageStructure, null, 2));
    
  } catch (error) {
    console.error('Error:', error);
    await page.screenshot({ path: 'debug-error.png' });
  }
  
  await browser.close();
})();