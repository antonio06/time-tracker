import { expect, type Locator, type Page } from '@playwright/test';

// The user only lives in memory, so reloading the page logs out: every test enters through the form

export const login = async (page: Page, username = 'user1', password = 'test'): Promise<void> => {
  await page.goto('/');
  // exact: the create account page also has a "Confirm Password" field
  await page.getByPlaceholder('Username', { exact: true }).fill(username);
  await page.getByPlaceholder('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Login' }).click();
};

// "November 2026 loaded." is in the status line, which is visually hidden once the month is ready
export const expectPeriodLoaded = async (page: Page, periodName: string): Promise<void> => {
  await expect(page.getByRole('heading', { name: periodName, exact: true })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: `${periodName} loaded.` })).toBeAttached();
};

// Logs in as user1 and waits for the default month of the mock, November 2026
export const openTimeTracker = async (page: Page): Promise<void> => {
  await login(page);
  await expect(page).toHaveURL(/\/time-tracker$/);
  await expectPeriodLoaded(page, 'November 2026');
};

export const selectMonth = async (page: Page, monthName: string): Promise<void> => {
  await page.getByRole('combobox', { name: 'Month' }).selectOption({ label: monthName });
};

export const selectYear = async (page: Page, year: number): Promise<void> => {
  await page.getByRole('combobox', { name: 'Year' }).selectOption(String(year));
};

// The table. A task row is found by the button that deletes it, which is named after the task
export const taskRow = (page: Page, taskName: string): Locator => (
  page.getByRole('row').filter({ has: page.getByRole('button', { name: `Delete ${taskName}`, exact: true }) })
);

export const totalRow = (page: Page): Locator => (
  page.getByRole('row').filter({ has: page.getByRole('cell', { name: 'Total', exact: true }) })
);

// The cells of a task row are: delete button, name, one per day and the total
export const taskTotal = (page: Page, taskName: string): Locator => taskRow(page, taskName).getByRole('cell').last();

// The cells of the total row are: "Total", an empty one, one per day and the month total
export const dayTotal = (page: Page, dayOfMonth: number): Locator => totalRow(page).getByRole('cell').nth(dayOfMonth + 1);
export const monthTotal = (page: Page): Locator => totalRow(page).getByRole('cell').last();

// e.g. hoursInput(page, 'Task 1', 'Monday, November 2')
export const hoursInput = (page: Page, taskName: string, dayLabel: string): Locator => (
  page.getByLabel(`Hours for ${taskName} on ${dayLabel}`, { exact: true })
);

export const saveButton = (page: Page): Locator => page.getByRole('button', { name: 'Save', exact: true });
export const addTaskButton = (page: Page): Locator => page.getByRole('button', { name: 'Add Task', exact: true });
export const excelButton = (page: Page): Locator => page.getByRole('button', { name: 'Generate excel', exact: true });

// The alerts are two live regions that are always in the page: "alert" for errors and warnings, "status"
// for the success message. The status line of the month is a status too, hence the text
export const errorAlert = (page: Page, text: string | RegExp): Locator => page.getByRole('alert').filter({ hasText: text });
export const successAlert = (page: Page, text: string | RegExp): Locator => page.getByRole('status').filter({ hasText: text });

// Answers the next window.confirm and gives back its message. Call it before the click that opens it
// and await the result after: `const message = answerNextDialog(page, 'dismiss'); await click(); await message`
export const answerNextDialog = (page: Page, action: 'accept' | 'dismiss'): Promise<string> => (
  new Promise((resolve) => {
    page.once('dialog', async (dialog) => {
      const message = dialog.message();
      await (action === 'accept' ? dialog.accept() : dialog.dismiss());
      resolve(message);
    });
  })
);

// A promise that is resolved by hand, to hold a response until the test decides to let it through
export const createGate = (): { opened: Promise<void>; open: () => void } => {
  let open: () => void = () => { };
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { opened, open };
};
