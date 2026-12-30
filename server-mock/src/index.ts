import { serve } from '@hono/node-server';
import { createApp } from './app';
import { logSimulation, readSimulation } from './simulation';
import { readSessionTtl } from './sessions';

// Port 3001 unless MOCK_PORT says otherwise. The end-to-end tests use another one, so they never
// meet the mock that `npm run dev:all` starts
const port = Number(process.env.MOCK_PORT) || 3001;

const simulation = readSimulation(process.env);
const sessionTtlMs = readSessionTtl(process.env);

const app = createApp({
  simulation,
  sessionTtlMs,
  // Only for the end-to-end tests. The data lives in memory, so a restart also resets it
  enableReset: process.env.MOCK_ENABLE_RESET === 'true',
  logRequests: true,
});

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`API running on ${info.port}`);
  logSimulation(simulation);
  if (sessionTtlMs > 0) {
    console.log(`Sessions expire after ${sessionTtlMs} ms (MOCK_SESSION_TTL_MS)`);
  }
});
