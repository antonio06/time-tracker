import { test, expect } from './support/test';
import {
  answerNextDialog,
  expectPeriodLoaded,
  hoursInput,
  openTimeTracker,
  saveButton,
  selectYear,
  successAlert,
} from './support/helpers';
import type { Locator, Page } from '@playwright/test';

// The expected numbers come from server-mock/src/mock-data.ts (user1): the sum of the hours of the tasks of the
// year, divided by the Monday-to-Friday days of the whole year without the national holidays of
// server-mock/src/holidays.ts (261 days from Monday to Friday, and 7 holidays among them: 254 working days both
// in 2025 and in 2026)
//   2026: 1859.20 hours, 7.32 per working day
//   2025: 1936.00 hours, 7.62 per working day

// A figure is a <dt> with its label and a <dd> with its value. The role of a <dt> (term) gets no name from its
// content, so getByRole('term', { name }) finds nothing: the label is found by its text
const figure = (page: Page, label: string): Locator => (
  page.locator('dl > div').filter({ has: page.getByText(label, { exact: true }) }).locator('dd')
);
const total = (page: Page): Locator => figure(page, 'Total worked hours');
const average = (page: Page): Locator => figure(page, 'Average hours per working day');

const openYearlySummary = async (page: Page, year: number): Promise<void> => {
  await page.getByRole('link', { name: 'Yearly summary' }).click();
  await expect(page).toHaveURL(/\/yearly-summary$/);
  await expect(page.getByRole('heading', { name: 'Yearly Summary' })).toBeVisible();
  await expect(page.getByRole('heading', { name: String(year), exact: true })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: `${year} loaded.` })).toBeAttached();
};

test.describe('Yearly summary', () => {
  test.beforeEach(async ({ page }) => {
    await openTimeTracker(page);
  });

  test('Should show the total hours and the average of 2026', async ({ page }) => {
    // Arrange

    // Act
    await openYearlySummary(page, 2026);

    // Assert
    await expect(total(page)).toHaveText('1859.20');
    await expect(average(page)).toHaveText('7.32');
  });

  test('Should show the total hours and the average of the year that was selected in the time tracker', async ({ page }) => {
    // Arrange
    await selectYear(page, 2025);
    await expectPeriodLoaded(page, 'November 2025');

    // Act
    await openYearlySummary(page, 2025);

    // Assert
    await expect(total(page)).toHaveText('1936.00');
    await expect(average(page)).toHaveText('7.62');
  });

  test('Should show a change once it is saved', async ({ page }) => {
    // Arrange
    // 0.5 hours become 2: 1.5 more in the year, 1860.70 in total and 7.33 per working day
    await hoursInput(page, 'Task 1', 'Monday, November 2').fill('2');
    await saveButton(page).click();
    await expect(successAlert(page, 'Dashboard saved successfully')).toBeVisible();
    await expectPeriodLoaded(page, 'November 2026');

    // Act
    await openYearlySummary(page, 2026);

    // Assert
    await expect(total(page)).toHaveText('1860.70');
    await expect(average(page)).toHaveText('7.33');
  });

  test('Should not show a change that was not saved', async ({ page }) => {
    // Arrange
    await hoursInput(page, 'Task 1', 'Monday, November 2').fill('2');

    // Act
    const dialog = answerNextDialog(page, 'accept');
    await page.getByRole('link', { name: 'Yearly summary' }).click();
    await dialog;

    // Assert
    await expect(page).toHaveURL(/\/yearly-summary$/);
    await expect(page.getByRole('status').filter({ hasText: '2026 loaded.' })).toBeAttached();
    await expect(total(page)).toHaveText('1859.20');
    await expect(average(page)).toHaveText('7.32');
  });

  test('Should go back to the time tracker with the same year', async ({ page }) => {
    // Arrange
    await selectYear(page, 2025);
    await expectPeriodLoaded(page, 'November 2025');
    await openYearlySummary(page, 2025);

    // Act
    await page.getByRole('link', { name: 'Back to Monthly Timesheet' }).click();

    // Assert
    await expect(page).toHaveURL(/\/time-tracker$/);
    await expectPeriodLoaded(page, 'November 2025');
  });
});
