import { test as base, expect } from '@playwright/test';
import { MOCK_URL } from './urls';

// `test` of every spec. Before each test the mock goes back to its original data (user1 and his tasks, no
// other accounts), as the tests save, create accounts and delete tasks. The data lives in memory, so this
// is what keeps one test from seeing what the previous one did. Needs one worker (see playwright.config.ts)
export const test = base.extend<{ resetMock: void }>({
  resetMock: [
    async ({ request }, use) => {
      const response = await request.post(`${MOCK_URL}/api/test/reset`);
      expect(response.ok(), 'The reset of the mock failed: is it running with MOCK_ENABLE_RESET=true?').toBe(true);
      await use();
    },
    { auto: true },
  ],
});

export { expect };
