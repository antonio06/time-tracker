import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect } from './support/test';
import { expectPeriodLoaded, openTimeTracker } from './support/helpers';

// Automatic check of axe-core on every page: WCAG 2.0, 2.1 and 2.2 levels A and AA. An automatic check only
// finds part of the problems, so it does not replace trying the pages with a keyboard and a screen reader.
// When a rule has to be left out, do it in that test only, with the reason and the issue

const checkAccessibility = async (page: Page): Promise<string[]> => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  // Readable when it fails: the rule, what it asks for and the elements that break it
  return results.violations.map((violation) => (
    `${violation.id}: ${violation.help} (${violation.nodes.map((node) => node.target.join(' ')).join(' | ')})`
  ));
};

test.describe('Accessibility', () => {
  test('Should have no violations in the login', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();

    // Act
    const violations = await checkAccessibility(page);

    // Assert
    expect(violations).toEqual([]);
  });

  test('Should have no violations in the login with an error on screen', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Username is required' })).toBeVisible();

    // Act
    const violations = await checkAccessibility(page);

    // Assert
    expect(violations).toEqual([]);
  });

  test('Should have no violations in create account', async ({ page }) => {
    // Arrange
    await page.goto('/create-account');
    await expect(page.getByRole('heading', { name: 'Create Account' })).toBeVisible();

    // Act
    const violations = await checkAccessibility(page);

    // Assert
    expect(violations).toEqual([]);
  });

  test('Should have no violations in the time tracker', async ({ page }) => {
    // Arrange
    await openTimeTracker(page);

    // Act
    const violations = await checkAccessibility(page);

    // Assert
    expect(violations).toEqual([]);
  });

  test('Should have no violations in the yearly summary', async ({ page }) => {
    // Arrange
    await openTimeTracker(page);
    await page.getByRole('link', { name: 'Yearly summary' }).click();
    await expectPeriodLoaded(page, '2026');

    // Act
    const violations = await checkAccessibility(page);

    // Assert
    expect(violations).toEqual([]);
  });

  test('Should have no violations in change password', async ({ page }) => {
    // Arrange
    await openTimeTracker(page);
    await page.getByRole('link', { name: 'Change password' }).click();
    await expect(page.getByRole('heading', { name: 'Change Password' })).toBeVisible();

    // Act
    const violations = await checkAccessibility(page);

    // Assert
    expect(violations).toEqual([]);
  });

  test('Should have no violations in the page that is not found', async ({ page }) => {
    // Arrange
    await page.goto('/does-not-exist');
    await expect(page.getByRole('heading', { name: '404 - Page Not Found' })).toBeVisible();

    // Act
    const violations = await checkAccessibility(page);

    // Assert
    expect(violations).toEqual([]);
  });
});
