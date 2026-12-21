import type { Page } from '@playwright/test';
import { test, expect } from './support/test';
import {
  answerNextDialog,
  createGate,
  errorAlert,
  hoursInput,
  login,
  openTimeTracker,
  successAlert,
} from './support/helpers';

// Through the header, as a user does: the user only lives in memory, so a page.goto would log out
const openChangePassword = async (page: Page): Promise<void> => {
  await page.getByRole('link', { name: 'Change password' }).click();
  // The URL changes before the new page is rendered
  await expect(page.getByRole('heading', { name: 'Change Password' })).toBeVisible();
};

const currentPasswordInput = (page: Page) => page.getByLabel('Current password', { exact: true });
const newPasswordInput = (page: Page) => page.getByLabel('New password', { exact: true });
const repeatPasswordInput = (page: Page) => page.getByLabel('Repeat new password', { exact: true });
const submitButton = (page: Page) => page.getByRole('button', { name: 'Change password', exact: true });

const submitPasswords = async (page: Page, currentPassword: string, newPassword: string, repetition = newPassword): Promise<void> => {
  await currentPasswordInput(page).fill(currentPassword);
  await newPasswordInput(page).fill(newPassword);
  await repeatPasswordInput(page).fill(repetition);
  await submitButton(page).click();
};

const logout = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: 'Log out', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
};

test.describe('Change password', () => {
  test.beforeEach(async ({ page }) => {
    await openTimeTracker(page);
  });

  test('Should change the password: the new one works and the old one does not', async ({ page }) => {
    // Arrange
    await openChangePassword(page);

    // Act
    await submitPasswords(page, 'test', 'secret123');

    // Assert
    await expect(successAlert(page, 'Password changed successfully')).toBeVisible();
    for (const input of [currentPasswordInput(page), newPasswordInput(page), repeatPasswordInput(page)]) {
      await expect(input).toHaveValue('');
    }

    // Act
    await logout(page);
    await login(page, 'user1', 'test');

    // Assert
    await expect(errorAlert(page, 'Wrong credentials')).toBeVisible();

    // Act
    await login(page, 'user1', 'secret123');

    // Assert
    await expect(page).toHaveURL(/\/time-tracker$/);
  });

  test('Should not change the password when the current one is wrong', async ({ page }) => {
    // Arrange
    await openChangePassword(page);

    // Act
    await submitPasswords(page, 'wrong', 'secret123');

    // Assert: the user stays logged in and can correct what was typed
    await expect(errorAlert(page, 'Failed to change password: Current password is wrong')).toBeVisible();
    await expect(newPasswordInput(page)).toHaveValue('secret123');

    // Act
    await logout(page);
    await login(page, 'user1', 'test');

    // Assert
    await expect(page).toHaveURL(/\/time-tracker$/);
  });

  test('Should not send a new password that is too short or whose repetition does not match', async ({ page }) => {
    // Arrange
    await openChangePassword(page);
    const requests: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/api/change-password') {
        requests.push(request.method());
      }
    });

    // Act
    await submitPasswords(page, 'test', 'secret1');

    // Assert
    await expect(errorAlert(page, 'New password must have at least 8 characters')).toBeVisible();

    // Act
    await submitPasswords(page, 'test', 'secret123', 'secret124');

    // Assert
    await expect(errorAlert(page, 'Passwords do not match')).toBeVisible();
    expect(requests).toEqual([]);
  });

  test('Should not accept the current password as the new one', async ({ page }) => {
    // Arrange: the password of user1 is shorter than the minimum, so it is changed first
    await openChangePassword(page);
    await submitPasswords(page, 'test', 'secret123');
    await expect(successAlert(page, 'Password changed successfully')).toBeVisible();

    // Act
    await submitPasswords(page, 'secret123', 'secret123');

    // Assert
    await expect(errorAlert(page, 'New password must be different from the current one')).toBeVisible();
  });

  test('Should ignore a second submit while the change is being sent', async ({ page }) => {
    // Arrange
    await openChangePassword(page);
    const gate = createGate();
    const requests: string[] = [];
    await page.route((url) => url.pathname === '/api/change-password', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      requests.push(route.request().url());
      await gate.opened;
      await route.continue();
    });

    // Act
    await submitPasswords(page, 'test', 'secret123');

    // Assert
    await expect(page.getByRole('status').filter({ hasText: 'Changing password…' })).toBeVisible();
    await expect(submitButton(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(newPasswordInput(page)).toHaveAttribute('readonly', '');

    // Act: Playwright waits for an aria-disabled button, so the click a user can make has to be forced
    await submitButton(page).click({ force: true });
    await newPasswordInput(page).press('Enter');
    gate.open();

    // Assert
    await expect(successAlert(page, 'Password changed successfully')).toBeVisible();
    expect(requests).toHaveLength(1);
  });

  test('Should ask before leaving the time tracker by the header link with unsaved changes', async ({ page }) => {
    // Arrange
    await hoursInput(page, 'Task 1', 'Monday, November 2').fill('2');

    // Act
    const cancelled = answerNextDialog(page, 'dismiss');
    await page.getByRole('link', { name: 'Change password' }).click();

    // Assert
    expect(await cancelled).toBe('You have unsaved changes. Do you want to leave anyway?');
    await expect(page).toHaveURL(/\/time-tracker$/);
    await expect(hoursInput(page, 'Task 1', 'Monday, November 2')).toHaveValue('2');
  });
});
