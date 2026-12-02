/// <reference types="node" />
import type { MiddlewareHandler } from 'hono';

// Optional simulation of a slow or failing API, to reproduce race conditions in the
// frontend. Both are off by default. Set the variables in the terminal that starts
// the mock server (see the README).
//   MOCK_MAX_DELAY_MS: every request waits a random time between 0 and this value
//   MOCK_FAIL_RATE:    probability (0 to 1) that GET /api/dashboard fails
const readPositiveNumber = (value: string | undefined): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

export const maxDelayMs = readPositiveNumber(process.env.MOCK_MAX_DELAY_MS);
export const failRate = Math.min(readPositiveNumber(process.env.MOCK_FAIL_RATE), 1);

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const randomDelay: MiddlewareHandler = async (_context, next) => {
  await sleep(Math.round(Math.random() * maxDelayMs));
  await next();
};

// The body is plain text on purpose: the client calls res.json() without checking
// res.ok, so a JSON error would show an empty table instead of reaching the catch
export const randomFailure: MiddlewareHandler = async (context, next) => {
  if (Math.random() < failRate) {
    return context.text('Simulated failure', 500);
  }
  await next();
};

export const logSimulation = (): void => {
  if (maxDelayMs > 0) {
    console.log(`Simulating a random delay of 0 to ${maxDelayMs} ms on every request (MOCK_MAX_DELAY_MS)`);
  }
  if (failRate > 0) {
    console.log(`Simulating failures on GET /api/dashboard with probability ${failRate} (MOCK_FAIL_RATE)`);
  }
};
