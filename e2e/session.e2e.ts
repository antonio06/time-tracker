import type { Page } from '@playwright/test';
import { test, expect } from './support/test';
import { answerNextDialog, createGate, errorAlert, expectPeriodLoaded, hoursInput, openTimeTracker, saveButton, selectMonth, successAlert, taskRow } from './support/helpers';
import { MOCK_URL } from './support/urls';

// The session lives in a cookie of the server, and a private route asks for it after a load of the page

const isMeRequest = (url: URL): boolean => url.pathname === '/api/me';

const checkingStatus = (page: Page) => page.getByRole('status').filter({ hasText: 'Checking session…' });
const loginHeading = (page: Page) => page.getByRole('heading', { name: 'Login' });
const logoutButton = (page: Page) => page.getByRole('button', { name: 'Log out', exact: true });
const isLogoutRequest = (url: URL): boolean => url.pathname === '/api/logout';

// On the login that is on screen, without loading the page
const fillLogin = async (page: Page): Promise<void> => {
  await page.getByPlaceholder('Username', { exact: true }).fill('user1');
  await page.getByPlaceholder('Password', { exact: true }).fill('test');
  await page.getByRole('button', { name: 'Login' }).click();
};

// What the server says, as in server-mock/src/auth.ts
const SESSION_ENDED_MESSAGE = 'Your session has ended. Log in again in another tab, then retry';
const OTHER_USER_MESSAGE = 'This browser is logged in as another user. Log in again in another tab, then retry';

// A new account, which replaces the session that the browser had
const signUp = async (page: Page, userName: string): Promise<void> => {
  await page.goto('/create-account');
  await page.getByPlaceholder('Username', { exact: true }).fill(userName);
  await page.getByPlaceholder('Password', { exact: true }).fill('secret123');
  await page.getByPlaceholder('Confirm Password', { exact: true }).fill('secret123');
  await page.getByRole('button', { name: 'Create Account' }).click();
  await expectPeriodLoaded(page, 'November 2026');
};

test.describe('Session', () => {
  test('Should keep the user after reloading a private page', async ({ page }) => {
    // Arrange
    await openTimeTracker(page);

    // Act
    await page.reload();

    // Assert
    await expect(page.getByText('user1', { exact: true })).toBeVisible();
    await expectPeriodLoaded(page, 'November 2026');
    await expect(page).toHaveURL(/\/time-tracker$/);
  });

  for (const { path, heading } of [
    { path: '/', heading: 'Login' },
    { path: '/create-account', heading: 'Create Account' },
    { path: '/does-not-exist', heading: '404 - Page Not Found' },
  ]) {
    test(`Should show ${path} even when the session can't be checked`, async ({ page }) => {
      // Arrange
      await page.route(isMeRequest, (route) => route.fulfill({ status: 500, json: { error: 'Boom' } }));

      // Act
      await page.goto(path);

      // Assert
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    });
  }

  test('Should not show the login while the session of a private page is checked', async ({ page }) => {
    // Arrange
    await openTimeTracker(page);
    const gate = createGate();
    await page.route(isMeRequest, async (route) => {
      await gate.opened;
      await route.continue();
    });

    // Act
    await page.reload();

    // Assert
    await expect(checkingStatus(page)).toBeVisible();
    await expect(loginHeading(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/time-tracker$/);
    gate.open();
    await expectPeriodLoaded(page, 'November 2026');
  });

  test('Should offer to retry when the session of a private page could not be checked', async ({ page }) => {
    // Arrange
    await openTimeTracker(page);
    await page.route(isMeRequest, (route) => route.fulfill({ status: 500, json: { error: 'Boom' } }));
    await page.reload();
    await expect(page.getByRole('status').filter({ hasText: 'Your session could not be checked.' })).toBeVisible();
    await expect(page).toHaveURL(/\/time-tracker$/);

    // Act
    await page.unroute(isMeRequest);
    await page.getByRole('button', { name: 'Retry' }).click();

    // Assert
    await expectPeriodLoaded(page, 'November 2026');
  });

  test('Should not bring the user back on a reload after logging out', async ({ page }) => {
    // Arrange
    await openTimeTracker(page);
    await logoutButton(page).click();
    await expect(loginHeading(page)).toBeVisible();

    // Act
    await page.goto('/time-tracker');

    // Assert
    await expect(loginHeading(page)).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });

  test('Should allow editing again after logging out and in without reloading', async ({ page }) => {
    // Arrange
    await openTimeTracker(page);
    await logoutButton(page).click();
    await expect(loginHeading(page)).toBeVisible();

    // Act
    // Not login(), which loads the page again and would start with a clean context
    await fillLogin(page);
    await expectPeriodLoaded(page, 'November 2026');
    await hoursInput(page, 'Task 1', 'Monday, November 2').fill('2');

    // Assert
    await expect(hoursInput(page, 'Task 1', 'Monday, November 2')).toHaveValue('2');
    await expect(saveButton(page)).not.toHaveAttribute('aria-disabled', 'true');
    await expect(logoutButton(page)).not.toHaveAttribute('aria-disabled', 'true');
  });

  test('Should log out when the server has already forgotten the session', async ({ page, request }) => {
    // Arrange
    await openTimeTracker(page);
    // Like a restart of the mock: the reset forgets every session
    await request.post(`${MOCK_URL}/api/test/reset`);

    // Act
    await logoutButton(page).click();

    // Assert
    await expect(loginHeading(page)).toBeVisible();
  });

  test('Should stay in, with the changes, when the logout fails, and leave on the next attempt', async ({ page }) => {
    // Arrange
    await openTimeTracker(page);
    await hoursInput(page, 'Task 1', 'Monday, November 2').fill('2');
    await page.route(isLogoutRequest, (route) => route.fulfill({ status: 500, json: { error: 'Boom' } }));
    const firstQuestion = answerNextDialog(page, 'accept');

    // Act
    await logoutButton(page).click();
    await firstQuestion;

    // Assert
    await expect(errorAlert(page, 'Failed to log out: Boom')).toBeVisible();
    await expect(page).toHaveURL(/\/time-tracker$/);
    await expect(hoursInput(page, 'Task 1', 'Monday, November 2')).toHaveValue('2');
    await expect(saveButton(page)).not.toHaveAttribute('aria-disabled', 'true');

    await page.unroute(isLogoutRequest);
    const secondQuestion = answerNextDialog(page, 'accept');
    await logoutButton(page).click();
    await secondQuestion;
    await expect(loginHeading(page)).toBeVisible();
  });

  test('Should block the month while logging out, also on a page opened meanwhile', async ({ page }) => {
    // Arrange
    await openTimeTracker(page);
    const gate = createGate();
    await page.route(isLogoutRequest, async (route) => {
      await gate.opened;
      await route.continue();
    });
    await page.getByRole('link', { name: 'Change password' }).click();
    await expect(page.getByRole('heading', { name: 'Change Password' })).toBeVisible();

    // Act
    await logoutButton(page).click();
    await page.getByRole('link', { name: 'Back to Monthly Timesheet' }).click();

    // Assert
    // The month first: while it loads, the controls are blocked for that reason
    await expect(taskRow(page, 'Task 1')).toBeVisible();
    const loggingOut = page.getByRole('status').filter({ hasText: 'Logging out…' });
    await expect(loggingOut).toBeVisible();
    // A visually hidden message also counts as visible, as it measures 1x1 px
    expect((await loggingOut.boundingBox())?.height).toBeGreaterThan(1);
    await expect(hoursInput(page, 'Task 1', 'Monday, November 2')).toHaveAttribute('readonly', '');
    await expect(saveButton(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByRole('button', { name: 'Log out (logging out)' })).toBeVisible();

    // The answer is applied although the header that asked for it is gone
    gate.open();
    await expect(loginHeading(page)).toBeVisible();
  });

  for (const { form, userName, password, submitName } of [
    { form: 'log in', userName: 'user1', password: 'test', submitName: 'Login' },
    { form: 'sign up', userName: 'user2', password: 'secret123', submitName: 'Create Account' },
  ]) {
    test(`Should not let anyone ${form} until a pending logout ends`, async ({ page }) => {
      // Arrange
      await openTimeTracker(page);
      const gate = createGate();
      await page.route(isLogoutRequest, async (route) => {
        await gate.opened;
        await route.continue();
      });
      const submissions: string[] = [];
      page.on('request', (request) => {
        const { pathname } = new URL(request.url());
        if (pathname === '/api/login' || pathname === '/api/create-account') {
          submissions.push(pathname);
        }
      });
      await logoutButton(page).click();
      await page.goBack();
      await expect(loginHeading(page)).toBeVisible();
      if (submitName === 'Create Account') {
        await page.getByRole('link', { name: 'Create Account' }).click();
        await expect(page.getByRole('heading', { name: 'Create Account' })).toBeVisible();
      }
      const userNameInput = page.getByPlaceholder('Username', { exact: true });
      const passwordInput = page.getByPlaceholder('Password', { exact: true });
      const submit = page.getByRole('button', { name: submitName, exact: true });
      await userNameInput.fill(userName);
      await passwordInput.fill(password);
      if (submitName === 'Create Account') {
        await page.getByPlaceholder('Confirm Password', { exact: true }).fill(password);
      }

      // Act
      await passwordInput.press('Enter');
      // Playwright takes aria-disabled for disabled and would wait, but a user can click it
      await submit.click({ force: true });
      // There is nothing to wait for when nothing is sent: this gives the app time to do it if it did
      await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 250)));

      // Assert
      expect(submissions).toEqual([]);
      await expect(submit).toHaveAttribute('aria-disabled', 'true');
      const loggingOut = page.getByRole('status').filter({ hasText: 'Logging out…' });
      // A visually hidden message also counts as visible, as it measures 1x1 px
      expect((await loggingOut.boundingBox())?.height).toBeGreaterThan(1);

      gate.open();
      await expect(submit).not.toHaveAttribute('aria-disabled', 'true');
      await expect(userNameInput).toHaveValue(userName);
      await expect(passwordInput).toHaveValue(password);
      await submit.click();
      await expectPeriodLoaded(page, 'November 2026');
      // The new session is still alive: the late logout did not delete its cookie
      await page.reload();
      await expect(page.getByText(userName, { exact: true })).toBeVisible();
      await expectPeriodLoaded(page, 'November 2026');
    });
  }

  test('Should ignore a late answer about the session after logging in', async ({ page }) => {
    // Arrange
    const gate = createGate();
    await page.route(isMeRequest, async (route) => {
      await gate.opened;
      await route.fulfill({ json: { id: 999, name: 'stale-user' } });
    });
    await page.goto('/time-tracker');
    await expect(checkingStatus(page)).toBeVisible();
    // To the login without loading the page again, which would cancel the request. The router follows popstate
    await page.evaluate(() => {
      window.history.pushState(null, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(loginHeading(page)).toBeVisible();
    await fillLogin(page);
    await expectPeriodLoaded(page, 'November 2026');

    // Act
    const answer = page.waitForResponse((response) => isMeRequest(new URL(response.url())));
    gate.open();
    await (await answer).finished();
    // There is nothing to wait for when the answer is ignored: this gives the app time to apply it if it did
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 250)));

    // Assert
    await expect(page.getByText('user1', { exact: true })).toBeVisible();
    await expect(page.getByText('stale-user', { exact: true })).toHaveCount(0);
  });

  test('Should not save over the user who logged in on another tab', async ({ page, context }) => {
    // Arrange
    await openTimeTracker(page);
    const otherTab = await context.newPage();
    await signUp(otherTab, 'user2');
    await hoursInput(page, 'Task 1', 'Monday, November 2').fill('2');

    // Act
    await saveButton(page).click();

    // Assert
    await expect(errorAlert(page, `Error saving dashboard: Error: ${OTHER_USER_MESSAGE}`)).toBeVisible();
    await expect(hoursInput(page, 'Task 1', 'Monday, November 2')).toHaveValue('2');
    // The month of user2 is still empty
    await otherTab.reload();
    await expectPeriodLoaded(otherTab, 'November 2026');
    await expect(otherTab.getByRole('button', { name: /^Delete / })).toHaveCount(0);

    // Act: with user1 again on the other tab, the changes can be saved
    await openTimeTracker(otherTab);
    await saveButton(page).click();

    // Assert
    await expect(successAlert(page, 'Dashboard saved successfully')).toBeVisible();
    await otherTab.reload();
    await expectPeriodLoaded(otherTab, 'November 2026');
    await expect(hoursInput(otherTab, 'Task 1', 'Monday, November 2')).toHaveValue('2');
  });

  test('Should not show the data of the user who logged in on another tab', async ({ page, context }) => {
    // Arrange
    await openTimeTracker(page);
    const otherTab = await context.newPage();
    await signUp(otherTab, 'user2');

    // Act
    await selectMonth(page, 'December');

    // Assert
    await expect(page.getByRole('status').filter({ hasText: 'December 2026 could not be loaded. Editing is disabled.' })).toBeVisible();
    await expect(errorAlert(page, OTHER_USER_MESSAGE)).toBeVisible();
    await expect(page.getByRole('button', { name: /^Delete / })).toHaveCount(0);
    await expect(saveButton(page)).toHaveAttribute('aria-disabled', 'true');

    // Act
    await page.getByRole('link', { name: 'Yearly summary' }).click();

    // Assert
    await expect(page.getByRole('status').filter({ hasText: '2026 could not be loaded.' })).toBeVisible();
    await expect(errorAlert(page, OTHER_USER_MESSAGE)).toBeVisible();

    // Act
    await openTimeTracker(otherTab);
    await page.getByRole('button', { name: 'Retry' }).click();

    // Assert
    // The total of 2026 of user1, as in yearly-summary.e2e.ts
    await expect(page.getByText('1859.20', { exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Back to Monthly Timesheet' }).click();
    await expectPeriodLoaded(page, 'December 2026');
  });

  test('Should keep the changes when the session is gone, and save them after logging in on another tab', async ({ page, context, request }) => {
    // Arrange
    await openTimeTracker(page);
    await hoursInput(page, 'Task 1', 'Monday, November 2').fill('2');
    // Like a restart of the mock: the reset forgets every session
    await request.post(`${MOCK_URL}/api/test/reset`);

    // Act
    await saveButton(page).click();

    // Assert
    await expect(errorAlert(page, `Error saving dashboard: Error: ${SESSION_ENDED_MESSAGE}`)).toBeVisible();
    await expect(page).toHaveURL(/\/time-tracker$/);
    await expect(hoursInput(page, 'Task 1', 'Monday, November 2')).toHaveValue('2');

    // Act
    const otherTab = await context.newPage();
    await openTimeTracker(otherTab);
    await saveButton(page).click();

    // Assert
    await expect(successAlert(page, 'Dashboard saved successfully')).toBeVisible();
    await expectPeriodLoaded(page, 'November 2026');
    await expect(hoursInput(page, 'Task 1', 'Monday, November 2')).toHaveValue('2');
  });
});
