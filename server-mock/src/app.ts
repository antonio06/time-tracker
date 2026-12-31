import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { logger } from 'hono/logger';
import { getInitialWorkers } from './mock-data';
import * as model from './api-model';
import { routes } from './routes';
import { mapWorkerToUser } from './mappers';
import { noSimulation, createRandomDelay, createRandomFailure, createDelaySave, type Simulation } from './simulation';
import { getPasswordChangeError, isDashboardOfPeriod, isPasswordChange, isPasswordLongEnough, MIN_PASSWORD_LENGTH } from './validations';
import { getUserYears } from './years';
import { getHolidays } from './holidays';
import { createSessionStore } from './sessions';
import { answerSessionEnded, createRequireSession, type AppEnv } from './auth';

// The name has the app in it: on localhost the cookies are shared by every port
export const SESSION_COOKIE = 'time_tracker_session';

// Not readable from JavaScript. Without Secure, as the mock only runs on http on the local machine: a real
// backend has to add it. Without Max-Age, so it goes when the browser closes; the server decides if it expired
const sessionCookieOptions = { httpOnly: true, sameSite: 'Lax', path: '/' } as const;

export interface AppOptions {
  // Delays and failures on purpose. Off by default
  simulation: Simulation;
  // Registers POST /api/test/reset. Only for the end-to-end tests, which need every test to start from the
  // original data. Off by default, so the route doesn't exist (404) in a normal run
  enableReset: boolean;
  // Off by default, so the tests don't fill their output with a line per request
  logRequests: boolean;
  // How long a session lasts, in ms. With 0, the default, it doesn't expire
  sessionTtlMs: number;
}

const defaultOptions: AppOptions = { simulation: noSimulation, enableReset: false, logRequests: false, sessionTtlMs: 0 };

// Every app has its own data and sessions, so a test (or a restart of the server) starts from the initial one
// and nothing done to one app reaches another
export const createApp = (options: Partial<AppOptions> = {}): Hono<AppEnv> => {
  const { simulation, enableReset, logRequests, sessionTtlMs } = { ...defaultOptions, ...options };

  let workerDataListCopy: model.Worker[] = getInitialWorkers();
  const sessions = createSessionStore(sessionTtlMs);

  // For login and sign-up. The session that the browser had, if any, stops being valid
  const startSession = (context: Context, userId: number): void => {
    const previousToken = getCookie(context, SESSION_COOKIE);
    if (previousToken) {
      sessions.delete(previousToken);
    }
    setCookie(context, SESSION_COOKIE, sessions.create(userId), sessionCookieOptions);
  };

  const findWorker = (userId: number): model.Worker | undefined => (
    workerDataListCopy.find(user => user.id === userId)
  );

  // The user of the session cookie, if the session is alive and the user still exists
  const getSessionUserId = (context: Context): number | undefined => {
    const token = getCookie(context, SESSION_COOKIE);
    const userId = token ? sessions.getUserId(token) : undefined;
    return userId === undefined ? undefined : findWorker(userId)?.id;
  };

  const app = new Hono<AppEnv>();

  if (logRequests) {
    app.use(logger());
  }

  // No CORS headers: the app reaches the API through the proxy of Vite, on its own origin

  // The simulation is off by default. The failure goes after the delay so it also arrives late
  if (simulation.maxDelayMs > 0) {
    app.use('/api/*', createRandomDelay(simulation.maxDelayMs));
  }
  // Protected by default (see auth.ts), and before any handler: nothing is read or changed without a session
  app.use('/api/*', createRequireSession(getSessionUserId));
  if (simulation.failRate > 0) {
    app.get(routes.baseUrl, createRandomFailure(simulation.failRate));
  }
  // Registered before the PUT handler, so the data only changes when the wait is over
  if (simulation.saveDelayMs > 0) {
    app.put(routes.baseUrl, createDelaySave(simulation.saveDelayMs));
  }

  app.post(routes.login, async (context) => {
    const credentials = await context.req.json<model.UserCredentials>();

    const filteredUser = workerDataListCopy.find(user => user.name === credentials.name && user.password === credentials.password);
    if (filteredUser) {
      const user = mapWorkerToUser(filteredUser);
      startSession(context, user.id);
      return context.json(user);
    }
    return context.json(null);
  })

  // The user of the session, for the app to recover it after a reload
  app.get(routes.me, (context) => {
    const worker = findWorker(context.get('userId'));
    if (!worker) {
      return answerSessionEnded(context);
    }
    return context.json(mapWorkerToUser(worker));
  });

  // Always succeeds, also when the session is already gone (expired, or forgotten by a restart of the mock),
  // so the user can always log out
  app.post(routes.logout, (context) => {
    const token = getCookie(context, SESSION_COOKIE);
    if (token) {
      sessions.delete(token);
    }
    deleteCookie(context, SESSION_COOKIE, sessionCookieOptions);
    return context.json(true);
  });

  app.get(routes.baseUrl, (context) => {
    const monthId = Number(context.req.query('monthId'));
    const yearId = Number(context.req.query('yearId'));
    const userId = context.get('userId');

    const filteredData = workerDataListCopy.filter(user => user.id === userId).flatMap(user => user.dashboard.filter(task => task.monthId === monthId && task.yearId === yearId));
    return context.json(filteredData);
  });

  app.put(routes.baseUrl, async (context) => {
    const updatedDashboard = await context.req.json<unknown>();
    const monthId = Number(context.req.query('monthId'));
    const yearId = Number(context.req.query('yearId'));
    const userId = context.get('userId');
    // Looked for after the waits (the body, the simulated delay): a reset can have removed the user meanwhile
    const worker = findWorker(userId);
    if (!worker) {
      return answerSessionEnded(context);
    }
    // Checked before touching the data: a rejected request must not delete anything
    if (!isDashboardOfPeriod(updatedDashboard, monthId, yearId)) {
      return context.json({ error: `Every task must belong to month ${monthId} of ${yearId}` }, 400);
    }

    const otherMonths = worker.dashboard.filter(task => task.monthId !== monthId || task.yearId !== yearId);
    workerDataListCopy = workerDataListCopy.map(user => user.id === userId ? { ...user, dashboard: [...otherMonths, ...updatedDashboard] } : user);
    return context.json(true);
  });

  // Every task of the year, for the yearly summary
  app.get(routes.summary, (context) => {
    const yearIdParam = context.req.query('yearId');
    const yearId = Number(yearIdParam);
    const userId = context.get('userId');

    if (!yearIdParam || !Number.isInteger(yearId)) {
      return context.json({ error: 'yearId is required' }, 400);
    }

    const filteredData = workerDataListCopy.filter(user => user.id === userId).flatMap(user => user.dashboard.filter(task => task.yearId === yearId));
    return context.json(filteredData);
  });

  // The years the user can select in the time tracker
  app.get(routes.years, (context) => {
    const userId = context.get('userId');
    const dashboard = workerDataListCopy.filter(user => user.id === userId).flatMap(user => user.dashboard);
    return context.json(getUserYears(dashboard, new Date().getFullYear()));
  });

  // Spain's national holidays of a year, as "YYYY-MM-DD". A year without a list is a 404, not an empty
  // list: "no holidays" would be a wrong answer that nobody notices, and it would change the yearly average
  app.get(routes.holidays, (context) => {
    const yearIdParam = context.req.query('yearId');
    const yearId = Number(yearIdParam);

    if (!yearIdParam || !Number.isInteger(yearId)) {
      return context.json({ error: 'yearId is required' }, 400);
    }

    const holidays = getHolidays(yearId);
    if (!holidays) {
      return context.json({ error: `No holidays published for ${yearId}` }, 404);
    }
    return context.json(holidays);
  });

  app.post(routes.createAccount, async (context) => {
    const user = await context.req.json<model.UserCredentials>();

    if (!user.name || !user.password) {
      return context.json({ error: 'Name and password are required' }, 400);
    }

    if (!isPasswordLongEnough(user.password)) {
      return context.json({ error: `Password must have at least ${MIN_PASSWORD_LENGTH} characters` }, 400);
    }

    const exists = workerDataListCopy.some(w => w.name === user.name);
    if (exists) {
      return context.json({ error: 'User already exists' }, 409);
    }

    const newWorker = model.createEmptyWorker(user.name, user.password);
    workerDataListCopy = [...workerDataListCopy, newWorker];
    const userMapped = mapWorkerToUser(newWorker);
    startSession(context, userMapped.id);
    return context.json(userMapped);
  });

  // A wrong current password is a 400, not a 401: it says nothing about the session of the user
  app.post(routes.changePassword, async (context) => {
    const change = await context.req.json<unknown>();
    const userId = context.get('userId');
    // Looked for after reading the body: a reset can have removed the user meanwhile
    const worker = findWorker(userId);
    if (!worker) {
      return answerSessionEnded(context);
    }
    if (!isPasswordChange(change)) {
      return context.json({ error: 'Current password and new password are required' }, 400);
    }
    const error = getPasswordChangeError(change, worker.password);
    if (error) {
      return context.json({ error }, 400);
    }

    workerDataListCopy = workerDataListCopy.map(user => user.id === userId ? { ...user, password: change.newPassword } : user);
    return context.json(true);
  });

  if (enableReset) {
    app.post(routes.reset, (context) => {
      workerDataListCopy = getInitialWorkers();
      sessions.clear();
      return context.json(true);
    });
  }

  return app;
};
