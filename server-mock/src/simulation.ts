import type { MiddlewareHandler } from 'hono';

// Optional simulation of a slow or failing API, to reproduce race conditions in the
// frontend. All are off by default. Set the variables in the terminal that starts
// the mock server (see the README).
//   MOCK_MAX_DELAY_MS:  every request waits a random time between 0 and this value
//   MOCK_FAIL_RATE:     probability (0 to 1) that GET /api/dashboard fails
//   MOCK_SAVE_DELAY_MS: PUT /api/dashboard waits exactly this long before it is handled, so the
//                       data changes at the end of the wait and a GET sent meanwhile sees the old month
export interface Simulation {
  maxDelayMs: number;
  failRate: number;
  saveDelayMs: number;
}

// Everything off. What createApp() uses unless it is told otherwise, so the tests don't
// inherit the variables that were left in the terminal
export const noSimulation: Simulation = { maxDelayMs: 0, failRate: 0, saveDelayMs: 0 };

export const readPositiveNumber = (value: string | undefined): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

// Takes the variables as a parameter instead of reading process.env, so it can be tested with any of them
export const readSimulation = (env: Record<string, string | undefined>): Simulation => ({
  maxDelayMs: readPositiveNumber(env.MOCK_MAX_DELAY_MS),
  failRate: Math.min(readPositiveNumber(env.MOCK_FAIL_RATE), 1),
  saveDelayMs: readPositiveNumber(env.MOCK_SAVE_DELAY_MS),
});

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const createRandomDelay = (maxDelayMs: number): MiddlewareHandler => async (_context, next) => {
  await sleep(Math.round(Math.random() * maxDelayMs));
  await next();
};

// Fails like a real API would: an error status with a JSON body
export const createRandomFailure = (failRate: number): MiddlewareHandler => async (context, next) => {
  if (Math.random() < failRate) {
    return context.json({ error: 'Simulated failure' }, 500);
  }
  await next();
};

// Fixed, unlike the random delay: a slow PUT with a fast GET is what reproduces a save that is still pending
export const createDelaySave = (saveDelayMs: number): MiddlewareHandler => async (_context, next) => {
  await sleep(saveDelayMs);
  await next();
};

export const logSimulation = ({ maxDelayMs, failRate, saveDelayMs }: Simulation): void => {
  if (maxDelayMs > 0) {
    console.log(`Simulating a random delay of 0 to ${maxDelayMs} ms on every request (MOCK_MAX_DELAY_MS)`);
  }
  if (failRate > 0) {
    console.log(`Simulating failures on GET /api/dashboard with probability ${failRate} (MOCK_FAIL_RATE)`);
  }
  if (saveDelayMs > 0) {
    console.log(`Simulating a delay of ${saveDelayMs} ms on PUT /api/dashboard (MOCK_SAVE_DELAY_MS)`);
  }
};
