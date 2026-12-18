// Own ports, so the tests never meet the servers of `npm run dev:all` (3001 and 5173).
// Shared by playwright.config.ts, which starts the servers, and by the tests, which reset the mock
export const MOCK_PORT = 3101;
export const APP_PORT = 4173;

export const MOCK_URL = `http://localhost:${MOCK_PORT}`;
export const APP_URL = `http://localhost:${APP_PORT}`;
