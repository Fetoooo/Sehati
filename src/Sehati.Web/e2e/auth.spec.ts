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

test('patient can review permissions, grant access, and revoke it', async ({ page }) => {
  const initialPermissions = [
    {
      id: 'permission-1',
      patientId: '1',
      patientName: 'E2E Patient',
      doctorId: '17',
      doctorName: 'Dr. Dina Hassan',
      clinicName: 'Cairo Medical Center',
      scope: 'ViewOnly',
      grantedAt: '2026-11-01T10:00:00Z',
      expiresAt: '2026-11-08T10:00:00Z',
      isRevoked: false,
      isActive: true
    }
  ];
  await page.route('**/api/v1/consent/patient/1', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(initialPermissions) });
  });
  await mockLogin(page);
  await page.goto('/consent');
  await page.locator('#identifier').fill('patient@example.test');
  await page.locator('#password').fill('ValidPassword123');
  await page.locator('form.auth-form button[type="submit"]').click();

  await expect(page).toHaveURL(/\/consent$/);
  await expect(page.getByRole('heading', { name: 'Dr. Dina Hassan' })).toBeVisible();
  await page.getByRole('button', { name: /Grant New Permission/ }).click();
  await page.locator('input[formcontrolname="doctorName"]').fill('Dr. Samir Nabil');
  await page.locator('input[formcontrolname="clinicName"]').fill('Nile Medical Center');
  await page.locator('select[formcontrolname="scope"]').selectOption('ViewOnly');
  await page.getByRole('button', { name: /Authorize Access/ }).click();

  const newPermission = page.locator('.permission-card').filter({ hasText: 'Dr. Samir Nabil' });
  await expect(newPermission).toBeVisible();
  await expect(newPermission.getByText('Active')).toBeVisible();
  await newPermission.getByRole('button', { name: /Revoke Access/ }).click();

  await expect(newPermission.getByText('Revoked')).toBeVisible();
  await expect(newPermission.getByRole('button', { name: /Revoke Access/ })).toHaveCount(0);
});

test('patient can book an appointment and see it in the appointment list', async ({ page }) => {
  await page.route('**/api/v1/appointments', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await mockLogin(page);
  await page.goto('/appointments');
  await page.locator('#identifier').fill('patient@example.test');
  await page.locator('#password').fill('ValidPassword123');
  await page.locator('form.auth-form button[type="submit"]').click();

  await expect(page).toHaveURL(/\/appointments$/);
  await expect(page.locator('.appointment-card')).toHaveCount(0);
  await page.getByRole('button', { name: /Book New Appointment/ }).click();
  await page.locator('select[formcontrolname="doctorId"]').selectOption('doc-2');
  await page.locator('select[formcontrolname="clinicId"]').selectOption('2');
  const appointmentDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
  await page.locator('input[formcontrolname="appointmentDateTime"]').fill(appointmentDate);
  await page.locator('textarea[formcontrolname="notes"]').fill('Browser test appointment');
  await page.getByRole('button', { name: /Confirm Booking/ }).click();

  const appointment = page.locator('.appointment-card').filter({ hasText: 'Dr. Mohamed Khaled' });
  await expect(appointment).toBeVisible();
  await expect(appointment).toContainText('Nile Medical Center - Maadi');
  await expect(appointment).toContainText('Confirmed');
});
