import { test, expect } from './support/test';
import {
  addTaskButton,
  createGate,
  errorAlert,
  excelButton,
  expectPeriodLoaded,
  hoursInput,
  monthTotal,
  openTimeTracker,
  saveButton,
  selectMonth,
  selectYear,
  successAlert,
  taskTotal,
} from './support/helpers';
import type { Page, Route } from '@playwright/test';

// page.route holds, fails or lets through the responses of the mock, to put the page in the states that are
// hard to reach by hand: a response that arrives late, a month that fails to load and a save that is pending

const isMonthRequest = (url: URL, monthId: number): boolean => (
  url.pathname === '/api/dashboard' && url.searchParams.get('monthId') === String(monthId) && url.searchParams.get('yearId') === '2026'
);

const failWithServerError = (route: Route) => route.fulfill({
  status: 500,
  contentType: 'application/json',
  body: JSON.stringify({ error: 'Simulated failure' }),
});

// Waits until the page has had time to render what the last response gave it. An old response that is wrongly
// applied would show up in this frame, so an assertion made right after the response would pass too soon
const waitForRender = (page: Page): Promise<void> => (
  page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
);

// Alerts that have a message. The two live regions of an alert are always in the page, empty
const visibleAlerts = (page: Page) => page.getByRole('alert').filter({ hasText: /\S/ });

// A user can click a control that is only aria-disabled, and the page has to ignore it. Playwright treats
// aria-disabled as not enabled and would wait for it, so the click has to be forced
const clickUnavailable = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click({ force: true });

test.describe('Loading and saving states', () => {
  test.beforeEach(async ({ page }) => {
    await openTimeTracker(page);
  });

  test('Should ignore the response of a month that arrives after the one that is on screen', async ({ page }) => {
    // Arrange
    const december = createGate();
    await page.route((url) => isMonthRequest(url, 12), async (route) => {
      await december.opened;
      await route.continue();
    });

    // Act
    await selectMonth(page, 'December');
    await selectMonth(page, 'January');
    await expectPeriodLoaded(page, 'January 2026');
    const lateResponse = page.waitForResponse((response) => isMonthRequest(new URL(response.url()), 12));
    december.open();
    await (await lateResponse).finished();
    await waitForRender(page);

    // Assert
    await expect(page.getByRole('heading', { name: 'January 2026', exact: true })).toBeVisible();
    await expect(taskTotal(page, 'Task 3')).toHaveText('115.00');
    await expect(monthTotal(page)).toHaveText('115.00');
    await expect(page.getByRole('status').filter({ hasText: 'January 2026 loaded.' })).toBeAttached();
  });

  test('Should show no alert when the response of a month that was left fails', async ({ page }) => {
    // Arrange
    const december = createGate();
    await page.route((url) => isMonthRequest(url, 12), async (route) => {
      await december.opened;
      await failWithServerError(route);
    });

    // Act
    await selectMonth(page, 'December');
    await selectMonth(page, 'January');
    await expectPeriodLoaded(page, 'January 2026');
    const lateResponse = page.waitForResponse((response) => isMonthRequest(new URL(response.url()), 12));
    december.open();
    await (await lateResponse).finished();
    await waitForRender(page);

    // Assert
    await expect(visibleAlerts(page)).toHaveCount(0);
    await expect(taskTotal(page, 'Task 3')).toHaveText('115.00');
  });

  test('Should not let anything be done while a month is loading', async ({ page }) => {
    // Arrange
    const december = createGate();
    await page.route((url) => isMonthRequest(url, 12), async (route) => {
      await december.opened;
      await route.continue();
    });
    const saves: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'PUT') {
        saves.push(request.url());
      }
    });

    // Act
    await selectMonth(page, 'December');
    await clickUnavailable(page, 'Save');
    await clickUnavailable(page, 'Add Task');

    // Assert
    await expect(page.getByRole('status').filter({ hasText: 'Loading December 2026…' })).toBeAttached();
    for (const button of [saveButton(page), addTaskButton(page), excelButton(page)]) {
      await expect(button).toHaveAttribute('aria-disabled', 'true');
    }
    // The table was emptied: the tasks of November are not shown under the title of December
    await expect(page.getByRole('button', { name: /^Delete / })).toHaveCount(0);
    // Saving now would have replaced the whole month with an empty list
    expect(saves).toEqual([]);

    // Act
    december.open();

    // Assert
    await expectPeriodLoaded(page, 'December 2026');
    await expect(saveButton(page)).not.toHaveAttribute('aria-disabled', 'true');
    expect(saves).toEqual([]);
  });

  test('Should block the month that failed to load, and load it again with Retry', async ({ page }) => {
    // Arrange
    let isFailing = true;
    await page.route((url) => isMonthRequest(url, 12), async (route) => {
      if (isFailing) {
        await failWithServerError(route);
      } else {
        await route.continue();
      }
    });
    const saves: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'PUT') {
        saves.push(request.url());
      }
    });

    // Act
    await selectMonth(page, 'December');

    // Assert
    await expect(page.getByRole('status').filter({ hasText: 'December 2026 could not be loaded. Editing is disabled.' })).toBeVisible();
    await expect(errorAlert(page, 'Simulated failure')).toBeVisible();
    await expect(saveButton(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(addTaskButton(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(excelButton(page)).toHaveAttribute('aria-disabled', 'true');

    // Act
    await clickUnavailable(page, 'Save');

    // Assert: an empty table that failed to load must not be saved over the month
    expect(saves).toEqual([]);

    // Act
    isFailing = false;
    await page.getByRole('button', { name: 'Retry' }).click();

    // Assert
    await expectPeriodLoaded(page, 'December 2026');
    await expect(visibleAlerts(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(0);
    await expect(saveButton(page)).not.toHaveAttribute('aria-disabled', 'true');
  });

  test('Should let the selectors work after a month failed to load', async ({ page }) => {
    // Arrange
    await page.route((url) => isMonthRequest(url, 12), failWithServerError);
    await selectMonth(page, 'December');
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();

    // Act
    await selectMonth(page, 'January');

    // Assert
    await expectPeriodLoaded(page, 'January 2026');
    await expect(taskTotal(page, 'Task 3')).toHaveText('115.00');
    await expect(visibleAlerts(page)).toHaveCount(0);
  });

  test('Should warn that the holidays failed to load without blocking the month', async ({ page }) => {
    // Arrange
    // The holidays are loaded apart from the month, and nothing is lost if a holiday cell is typed in
    await page.route((url) => url.pathname === '/api/holidays' && url.searchParams.get('yearId') === '2025', failWithServerError);

    // Act
    await selectYear(page, 2025);

    // Assert
    await expectPeriodLoaded(page, 'November 2025');
    await expect(errorAlert(page, 'Error loading holidays')).toBeVisible();
    await expect(saveButton(page)).not.toHaveAttribute('aria-disabled', 'true');
    await expect(addTaskButton(page)).not.toHaveAttribute('aria-disabled', 'true');

    // Act
    await selectMonth(page, 'January');

    // Assert
    // Without the holidays nothing is blocked for being one: January 1, 2025 would be a holiday
    await expectPeriodLoaded(page, 'January 2025');
    await expect(hoursInput(page, 'Development', 'Wednesday, January 1')).toBeEnabled();
  });

  test('Should not let the page be left or changed while it is saving', async ({ page }) => {
    // Arrange
    const save = createGate();
    const saves: string[] = [];
    await page.route((url) => url.pathname === '/api/dashboard', async (route) => {
      if (route.request().method() !== 'PUT') {
        await route.fallback();
        return;
      }
      saves.push(route.request().url());
      await save.opened;
      await route.continue();
    });
    await hoursInput(page, 'Task 1', 'Monday, November 2').fill('2');

    // Act
    await saveButton(page).click();

    // Assert
    await expect(page.getByRole('status').filter({ hasText: 'Saving November 2026…' })).toBeAttached();
    await expect(saveButton(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(addTaskButton(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(excelButton(page)).toHaveAttribute('aria-disabled', 'true');
    // The month can be read but not edited
    await expect(hoursInput(page, 'Task 1', 'Monday, November 2')).toHaveAttribute('readonly', '');

    // Act: a second Save is ignored, and so is the change of month
    await clickUnavailable(page, 'Save');
    await selectMonth(page, 'December');

    // Assert
    await expect(errorAlert(page, 'Saving in progress. Please wait before changing the month.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'November 2026', exact: true })).toBeVisible();

    // Act: the way to the yearly summary stays closed, and so does the logout
    await page.getByRole('link', { name: 'Yearly summary' }).click();

    // Assert
    await expect(errorAlert(page, 'Saving in progress. Please wait before leaving the page.')).toBeVisible();
    await expect(page).toHaveURL(/\/time-tracker$/);

    // Act
    await page.getByRole('button', { name: 'Log out (not available while saving)', exact: true }).click({ force: true });

    // Assert
    await expect(page).toHaveURL(/\/time-tracker$/);
    expect(saves).toHaveLength(1);

    // Act
    save.open();

    // Assert: the result of the save is always shown, and the page is free again
    await expect(successAlert(page, 'Dashboard saved successfully')).toBeVisible();
    await expectPeriodLoaded(page, 'November 2026');
    await expect(hoursInput(page, 'Task 1', 'Monday, November 2')).toHaveValue('2');
    await expect(page.getByRole('button', { name: 'Log out', exact: true })).not.toHaveAttribute('aria-disabled', 'true');
    expect(saves).toHaveLength(1);
  });

  test('Should show the error and keep the changes when the save is rejected', async ({ page }) => {
    // Arrange
    await page.route((url) => url.pathname === '/api/dashboard', async (route) => {
      if (route.request().method() === 'PUT') {
        await failWithServerError(route);
      } else {
        await route.fallback();
      }
    });
    await hoursInput(page, 'Task 1', 'Monday, November 2').fill('2');

    // Act
    await saveButton(page).click();

    // Assert
    await expect(errorAlert(page, 'Error saving dashboard: Error: Simulated failure')).toBeVisible();
    await expectPeriodLoaded(page, 'November 2026');
    await expect(hoursInput(page, 'Task 1', 'Monday, November 2')).toHaveValue('2');
    // Still unsaved: changing the month asks to save first
    await selectMonth(page, 'December');
    await expect(errorAlert(page, 'You have unsaved changes. Please save before changing the month.')).toBeVisible();
  });
});
