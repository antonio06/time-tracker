import { test, expect } from './support/test';
import { errorAlert, expectPeriodLoaded, login, openTimeTracker } from './support/helpers';
import { APP_URL } from './support/urls';

test.describe('Access', () => {
  test('Should log in with valid credentials', async ({ page }) => {
    // Arrange

    // Act
    await login(page);

    // Assert
    await expect(page).toHaveURL(/\/time-tracker$/);
    await expect(page.getByRole('heading', { name: 'Monthly Timesheet' })).toBeVisible();
    await expect(page.getByText('user1', { exact: true })).toBeVisible();
    await expectPeriodLoaded(page, 'November 2026');
  });

  // The API is reached through the origin of the app, so the cookie is one of its own
  test('Should keep the session in an HttpOnly cookie after logging in', async ({ page }) => {
    // Arrange

    // Act
    await login(page);
    await expect(page.getByRole('heading', { name: 'Monthly Timesheet' })).toBeVisible();
    const cookies = await page.context().cookies(APP_URL);

    // Assert
    expect(cookies.find((cookie) => cookie.name === 'time_tracker_session')).toMatchObject({ httpOnly: true, sameSite: 'Lax' });
  });

  test('Should show an error and stay on the login with wrong credentials', async ({ page }) => {
    // Arrange

    // Act
    await login(page, 'user1', 'wrong-password');

    // Assert
    await expect(errorAlert(page, 'Wrong credentials')).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });

  test('Should show what is missing when the login form is empty', async ({ page }) => {
    // Arrange
    await page.goto('/');

    // Act
    await page.getByRole('button', { name: 'Login' }).click();

    // Assert
    await expect(errorAlert(page, 'Username is required')).toContainText('Password is required');
    await expect(page).toHaveURL(/\/$/);
  });

  test('Should create an account and enter with an empty month', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.getByRole('link', { name: 'Create Account' }).click();
    // The login page also has "Username" and "Password" fields, and the URL changes before the new page is rendered
    await expect(page.getByRole('heading', { name: 'Create Account' })).toBeVisible();

    // Act
    await page.getByPlaceholder('Username', { exact: true }).fill('user2');
    await page.getByPlaceholder('Password', { exact: true }).fill('secret123');
    await page.getByPlaceholder('Confirm Password', { exact: true }).fill('secret123');
    await page.getByRole('button', { name: 'Create Account' }).click();

    // Assert
    await expect(page).toHaveURL(/\/time-tracker$/);
    await expect(page.getByText('user2', { exact: true })).toBeVisible();
    await expectPeriodLoaded(page, 'November 2026');
    await expect(page.getByRole('button', { name: /^Delete / })).toHaveCount(0);
  });

  test('Should not create an account when the passwords do not match', async ({ page }) => {
    // Arrange
    await page.goto('/create-account');

    // Act
    await page.getByPlaceholder('Username', { exact: true }).fill('user2');
    await page.getByPlaceholder('Password', { exact: true }).fill('secret123');
    await page.getByPlaceholder('Confirm Password', { exact: true }).fill('other');
    await page.getByRole('button', { name: 'Create Account' }).click();

    // Assert
    await expect(errorAlert(page, 'Passwords do not match')).toBeVisible();
    await expect(page).toHaveURL(/\/create-account$/);
  });

  test('Should not create an account with a password of fewer than 8 characters', async ({ page }) => {
    // Arrange
    await page.goto('/create-account');

    // Act
    await page.getByPlaceholder('Username', { exact: true }).fill('user2');
    await page.getByPlaceholder('Password', { exact: true }).fill('secret1');
    await page.getByPlaceholder('Confirm Password', { exact: true }).fill('secret1');
    await page.getByRole('button', { name: 'Create Account' }).click();

    // Assert
    await expect(errorAlert(page, 'Password must have at least 8 characters')).toBeVisible();
    await expect(page).toHaveURL(/\/create-account$/);
  });

  test('Should not create an account that already exists', async ({ page }) => {
    // Arrange
    await page.goto('/create-account');

    // Act
    await page.getByPlaceholder('Username', { exact: true }).fill('user1');
    await page.getByPlaceholder('Password', { exact: true }).fill('secret123');
    await page.getByPlaceholder('Confirm Password', { exact: true }).fill('secret123');
    await page.getByRole('button', { name: 'Create Account' }).click();

    // Assert
    await expect(errorAlert(page, 'User already exists')).toBeVisible();
    await expect(page).toHaveURL(/\/create-account$/);
  });

  for (const path of ['/time-tracker', '/yearly-summary']) {
    test(`Should redirect ${path} to the login when there is no user`, async ({ page }) => {
      // Arrange

      // Act
      await page.goto(path);

      // Assert
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
    });
  }

  test('Should show the 404 page for an unknown route and go back to the login', async ({ page }) => {
    // Arrange
    await page.goto('/does-not-exist');

    // Act
    await expect(page.getByRole('heading', { name: '404 - Page Not Found' })).toBeVisible();
    await page.getByRole('link', { name: 'Go back to Home' }).click();

    // Assert
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
  });

  test('Should log out, and the Back button should not bring the session back', async ({ page }) => {
    // Arrange
    await openTimeTracker(page);

    // Act
    await page.getByRole('button', { name: 'Log out', exact: true }).click();

    // Assert
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();

    // Back is a navigation of the router, not a reload: only an empty user in memory sends it to the login again
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
  });
});
