import { test, expect } from './support/test';
import {
  addTaskButton,
  answerNextDialog,
  dayTotal,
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
  taskRow,
  taskTotal,
} from './support/helpers';
import type { Page } from '@playwright/test';

// The expected numbers come from server-mock/src/mock-data.ts (user1), with the rules of the app: a task
// only counts the days of its month, weekends included. November 2026 starts on a Sunday, so the 2nd is a Monday

const MONDAY = 'Monday, November 2';
const UNSAVED_CHANGES_ON_LEAVE = 'You have unsaved changes. Do you want to leave anyway?';

// Task 1 had 0.5 hours on the 2nd: with 2, its total goes from 26.20 to 27.70 and the month from 141.20 to 142.70
const editTask1 = async (page: Page, hours: string): Promise<void> => {
  await hoursInput(page, 'Task 1', MONDAY).fill(hours);
};

// Save and wait for the month to be loaded again: until then the table can't be edited
const saveAndWaitForReload = async (page: Page, periodName: string): Promise<void> => {
  await saveButton(page).click();
  await expect(successAlert(page, 'Dashboard saved successfully')).toBeVisible();
  await expectPeriodLoaded(page, periodName);
};

test.describe('Time tracker', () => {
  test.beforeEach(async ({ page }) => {
    await openTimeTracker(page);
  });

  test('Should show the tasks and the totals of November 2026', async ({ page }) => {
    // Arrange

    // Act

    // Assert
    await expect(taskTotal(page, 'Task 1')).toHaveText('26.20');
    await expect(taskTotal(page, 'Task 2')).toHaveText('115.00');
    await expect(monthTotal(page)).toHaveText('141.20');
    // 0.5 of Task 1 and 7 of Task 2 on Monday the 2nd
    await expect(dayTotal(page, 2)).toHaveText('7.50');
    await expect(hoursInput(page, 'Task 1', MONDAY)).toHaveValue('0.5');
  });

  test('Should not let the hours of a weekend be edited', async ({ page }) => {
    // Arrange

    // Act

    // Assert
    // Not the 1st: it is a holiday too, and its name says so
    await expect(hoursInput(page, 'Task 2', 'Sunday, November 8')).toBeDisabled();
    await expect(hoursInput(page, 'Task 2', 'Saturday, November 7')).toBeDisabled();
    await expect(hoursInput(page, 'Task 2', MONDAY)).toBeEnabled();
  });

  test('Should not let the hours of a national holiday be edited, and still show and count them', async ({ page }) => {
    // Arrange
    // January 1, 2026 is a Thursday and a holiday: Task 3 has 4.5 hours that day, which are part of its 115.00
    await selectMonth(page, 'January');
    await expectPeriodLoaded(page, 'January 2026');

    // Act

    // Assert
    // The name says that it is a holiday once the holidays have arrived, and they are loaded apart from the month
    const holiday = hoursInput(page, 'Task 3', 'Thursday, January 1 (holiday)');
    await expect(holiday).toBeDisabled();
    await expect(holiday).toHaveValue('4.5');
    await expect(hoursInput(page, 'Task 3', 'Friday, January 2')).toBeEnabled();
    await expect(taskTotal(page, 'Task 3')).toHaveText('115.00');
    await expect(monthTotal(page)).toHaveText('115.00');
  });

  test('Should call a holiday that falls on a weekend a holiday', async ({ page }) => {
    // Arrange

    // Act

    // Assert
    // November 1, 2026 is a Sunday and a holiday
    await expect(hoursInput(page, 'Task 2', 'Sunday, November 1 (holiday)')).toBeDisabled();
  });

  test('Should use the holidays of the year that is selected', async ({ page }) => {
    // Arrange
    await selectMonth(page, 'January');
    await expectPeriodLoaded(page, 'January 2026');

    // Act
    await selectYear(page, 2025);

    // Assert
    // January 1, 2025 is a Wednesday and a holiday, and the 2nd is not
    await expectPeriodLoaded(page, 'January 2025');
    await expect(hoursInput(page, 'Development', 'Wednesday, January 1 (holiday)')).toBeDisabled();
    await expect(hoursInput(page, 'Development', 'Thursday, January 2')).toBeEnabled();
  });

  test('Should show the tasks and the totals of the month that is selected', async ({ page }) => {
    // Arrange

    // Act
    await selectMonth(page, 'January');

    // Assert
    await expectPeriodLoaded(page, 'January 2026');
    await expect(taskTotal(page, 'Task 3')).toHaveText('115.00');
    await expect(taskRow(page, 'Task 1')).toHaveCount(0);
    await expect(monthTotal(page)).toHaveText('115.00');
  });

  test('Should show the tasks and the totals of the year that is selected', async ({ page }) => {
    // Arrange
    await selectMonth(page, 'January');
    await expectPeriodLoaded(page, 'January 2026');

    // Act
    await selectYear(page, 2025);

    // Assert
    await expectPeriodLoaded(page, 'January 2025');
    await expect(taskTotal(page, 'Development')).toHaveText('119.00');
    await expect(taskTotal(page, 'Meetings & reviews')).toHaveText('46.50');
    await expect(monthTotal(page)).toHaveText('165.50');
  });

  test('Should offer the years that the server gives', async ({ page }) => {
    // Arrange

    // Act
    const years = await page.getByRole('combobox', { name: 'Year' }).locator('option').allTextContents();

    // Assert
    // Not the exact list: the server adds the current year of its clock
    expect(years).toEqual(expect.arrayContaining(['2025', '2026']));
  });

  test('Should recalculate the totals as the hours are typed', async ({ page }) => {
    // Arrange

    // Act
    await editTask1(page, '2');

    // Assert
    await expect(taskTotal(page, 'Task 1')).toHaveText('27.70');
    await expect(taskTotal(page, 'Task 2')).toHaveText('115.00');
    await expect(dayTotal(page, 2)).toHaveText('9.00');
    await expect(monthTotal(page)).toHaveText('142.70');
  });

  test('Should round the hours to two decimals when leaving the cell', async ({ page }) => {
    // Arrange
    const cell = hoursInput(page, 'Task 1', MONDAY);

    // Act
    await cell.fill('1.005');
    // Rounded when it loses the focus, not on every key press, or 1.005 could not be typed
    await expect(cell).toHaveValue('1.005');
    await cell.press('Tab');

    // Assert
    await expect(cell).toHaveValue('1.01');
    await expect(dayTotal(page, 2)).toHaveText('8.01');
  });

  test('Should change the hours by a quarter with the arrow keys', async ({ page }) => {
    // Arrange
    const cell = hoursInput(page, 'Task 1', MONDAY);

    // Act
    await cell.focus();
    await cell.press('ArrowUp');

    // Assert
    await expect(cell).toHaveValue('0.75');
    await expect(taskTotal(page, 'Task 1')).toHaveText('26.45');
  });

  test('Should keep the hours after saving, also when the month is loaded again', async ({ page }) => {
    // Arrange
    await editTask1(page, '2');

    // Act
    await saveAndWaitForReload(page, 'November 2026');
    await selectMonth(page, 'December');
    await expectPeriodLoaded(page, 'December 2026');
    await selectMonth(page, 'November');
    await expectPeriodLoaded(page, 'November 2026');

    // Assert
    await expect(hoursInput(page, 'Task 1', MONDAY)).toHaveValue('2');
    await expect(monthTotal(page)).toHaveText('142.70');
  });

  test('Should add a task, and keep it after saving', async ({ page }) => {
    // Arrange

    // Act
    await addTaskButton(page).click();
    // The new task has no name yet
    await taskRow(page, 'untitled task').getByRole('textbox', { name: 'Task name' }).fill('New task');
    await hoursInput(page, 'New task', MONDAY).fill('3');

    // Assert
    await expect(taskTotal(page, 'New task')).toHaveText('3.00');
    await expect(monthTotal(page)).toHaveText('144.20');

    await saveAndWaitForReload(page, 'November 2026');
    await expect(taskTotal(page, 'New task')).toHaveText('3.00');
    await expect(monthTotal(page)).toHaveText('144.20');
  });

  test('Should delete a task, and keep it deleted after saving', async ({ page }) => {
    // Arrange

    // Act
    await page.getByRole('button', { name: 'Delete Task 2', exact: true }).click();

    // Assert
    await expect(taskRow(page, 'Task 2')).toHaveCount(0);
    await expect(monthTotal(page)).toHaveText('26.20');

    await saveAndWaitForReload(page, 'November 2026');
    await expect(taskRow(page, 'Task 2')).toHaveCount(0);
    await expect(taskTotal(page, 'Task 1')).toHaveText('26.20');
    await expect(monthTotal(page)).toHaveText('26.20');
  });

  test('Should keep the month when it is changed with unsaved changes', async ({ page }) => {
    // Arrange
    await editTask1(page, '2');

    // Act
    await selectMonth(page, 'December');

    // Assert
    await expect(errorAlert(page, 'You have unsaved changes. Please save before changing the month.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'November 2026', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Month' })).toHaveValue('11');
    await expect(hoursInput(page, 'Task 1', MONDAY)).toHaveValue('2');
  });

  test('Should keep the year when it is changed with unsaved changes', async ({ page }) => {
    // Arrange
    await editTask1(page, '2');

    // Act
    await selectYear(page, 2025);

    // Assert
    await expect(errorAlert(page, 'You have unsaved changes. Please save before changing the year.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'November 2026', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Year' })).toHaveValue('2026');
  });

  test('Should ask before leaving to the yearly summary with unsaved changes', async ({ page }) => {
    // Arrange
    await editTask1(page, '2');
    const link = page.getByRole('link', { name: 'Yearly summary' });

    // Act
    const cancelled = answerNextDialog(page, 'dismiss');
    await link.click();

    // Assert
    expect(await cancelled).toBe(UNSAVED_CHANGES_ON_LEAVE);
    await expect(page).toHaveURL(/\/time-tracker$/);
    await expect(hoursInput(page, 'Task 1', MONDAY)).toHaveValue('2');

    // Act
    const accepted = answerNextDialog(page, 'accept');
    await link.click();

    // Assert
    expect(await accepted).toBe(UNSAVED_CHANGES_ON_LEAVE);
    await expect(page).toHaveURL(/\/yearly-summary$/);
  });

  test('Should ask before logging out with unsaved changes', async ({ page }) => {
    // Arrange
    await editTask1(page, '2');
    const logout = page.getByRole('button', { name: 'Log out', exact: true });

    // Act
    const cancelled = answerNextDialog(page, 'dismiss');
    await logout.click();

    // Assert
    expect(await cancelled).toBe('You have unsaved changes. Do you want to log out anyway?');
    await expect(page).toHaveURL(/\/time-tracker$/);
    await expect(hoursInput(page, 'Task 1', MONDAY)).toHaveValue('2');

    // Act
    const accepted = answerNextDialog(page, 'accept');
    await logout.click();

    // Assert
    await accepted;
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
  });

  test('Should ask before the Back button leaves the page with unsaved changes', async ({ page }) => {
    // Arrange
    await editTask1(page, '2');

    // Act
    const cancelled = answerNextDialog(page, 'dismiss');
    await page.goBack();

    // Assert
    expect(await cancelled).toBe(UNSAVED_CHANGES_ON_LEAVE);
    await expect(page).toHaveURL(/\/time-tracker$/);
    await expect(hoursInput(page, 'Task 1', MONDAY)).toHaveValue('2');
  });

  test('Should not ask before leaving when there is nothing unsaved', async ({ page }) => {
    // Arrange
    const dialogs: string[] = [];
    page.on('dialog', async (dialog) => {
      dialogs.push(dialog.message());
      await dialog.dismiss();
    });

    // Act
    await page.getByRole('link', { name: 'Yearly summary' }).click();

    // Assert
    await expect(page).toHaveURL(/\/yearly-summary$/);
    expect(dialogs).toEqual([]);
  });

  test('Should download the Excel file of the month with the year in its name', async ({ page }) => {
    // Arrange

    // Act
    const download = page.waitForEvent('download');
    await excelButton(page).click();

    // Assert
    expect((await download).suggestedFilename()).toBe('time-tracker-2026-11.xlsx');
  });

  test('Should name the Excel file after the month and the year that are selected', async ({ page }) => {
    // Arrange
    await selectYear(page, 2025);
    await expectPeriodLoaded(page, 'November 2025');
    await selectMonth(page, 'March');
    await expectPeriodLoaded(page, 'March 2025');

    // Act
    const download = page.waitForEvent('download');
    await excelButton(page).click();

    // Assert
    expect((await download).suggestedFilename()).toBe('time-tracker-2025-03.xlsx');
  });
});
