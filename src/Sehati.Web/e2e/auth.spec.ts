import { expect, Page, test } from '@playwright/test';

const patientLoginResponse = {
  accessToken: 'e2e-access-token',
  refreshToken: 'e2e-refresh-token',
  expiresIn: 3600,
  tokenType: 'Bearer',
  user: {
    userId: 1,
    id: '1',
    fullName: 'E2E Patient',
    email: 'patient@example.test',
    phone: '+201000000000',
    roleId: 1,
    roleName: 'Patient',
    role: 'Patient',
    isActive: true,
    unifiedPatientId: 'SH-2026-000001',
    createdAt: '2026-12-01T00:00:00Z'
  }
};

async function mockLogin(page: Page, status = 200): Promise<void> {
  await page.route('**/api/v1/auth/login', async (route) => {
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: status === 200 ? JSON.stringify(patientLoginResponse) : JSON.stringify({ message: 'Invalid credentials.' })
    });
  });
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/api/health') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'Healthy',
          service: 'Sehati.API',
          version: '1.0.0',
          environment: 'E2E',
          timestampUtc: '2026-12-01T00:00:00Z'
        })
      });
      return;
    }

    await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
});

test('patient can sign in and reaches the existing dashboard route', async ({ page }) => {
  await mockLogin(page);
  await page.goto('/auth/login');

  await page.locator('#identifier').fill('patient@example.test');
  await page.locator('#password').fill('ValidPassword123');
  await page.locator('form.auth-form button[type="submit"]').click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { name: /Welcome back, E2E Patient/i })).toBeVisible();
});

test('sign-in returns an unauthenticated user to the protected route they requested', async ({ page }) => {
  await mockLogin(page);
  await page.goto('/dashboard');

  await expect(page).toHaveURL(/\/auth\/login\?/);
  await page.locator('#identifier').fill('patient@example.test');
  await page.locator('#password').fill('ValidPassword123');
  await page.locator('form.auth-form button[type="submit"]').click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { name: /Welcome back, E2E Patient/i })).toBeVisible();
});

test('invalid credentials show an error and keep the user on the login page', async ({ page }) => {
  await mockLogin(page, 401);
  await page.goto('/auth/login');

  await page.locator('#identifier').fill('patient@example.test');
  await page.locator('#password').fill('WrongPassword123');
  await page.locator('form.auth-form button[type="submit"]').click();

  await expect(page.locator('.alert-banner.error')).toContainText('Invalid credentials');
  await expect(page).toHaveURL(/\/auth\/login$/);
});

test('password visibility control switches between hidden and visible text', async ({ page }) => {
  await page.goto('/auth/login');
  const password = page.locator('#password');

  await expect(password).toHaveAttribute('type', 'password');
  await page.getByTitle('Show password').click();
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByTitle('Hide password').click();
  await expect(password).toHaveAttribute('type', 'password');
});
