import { createApp, SESSION_COOKIE } from './app';
import { EXPECTED_USER_HEADER, OTHER_USER_ERROR, SESSION_ENDED_ERROR } from './auth';
import { noSimulation } from './simulation';
import { getInitialWorkers } from './mock-data';
import { getHolidays } from './holidays';
import { routes } from './routes';
import type * as model from './api-model';

// The app is called in memory with app.request(): no port is opened. Every test creates its own app,
// and so its own data
type App = ReturnType<typeof createApp>;

interface SendOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

// async: app.request() is typed as Response | Promise<Response>
const send = async (app: App, path: string, { method = 'GET', body, headers }: SendOptions = {}): Promise<Response> => (
  app.request(path, {
    method,
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
);

const json = async <T>(response: Response): Promise<T> => (await response.json()) as T;

const novemberUrl = `${routes.baseUrl}?monthId=11&yearId=2026`;
const summaryUrl = `${routes.summary}?yearId=2026`;
const holidaysUrl = `${routes.holidays}?yearId=2026`;
const newAccount = { name: 'user2', password: 'secret123' };
const passwordChange = { currentPassword: 'test', newPassword: 'secret123' };

const user1Credentials = { name: 'user1', password: 'test' };

// What a browser would send back after this response: the "name=value" of the session cookie
const sessionCookie = (response: Response): string => (
  response.headers.get('Set-Cookie')?.split(';')[0] ?? ''
);

const logIn = async (app: App, credentials = user1Credentials, cookie?: string): Promise<string> => (
  sessionCookie(await send(app, routes.login, { method: 'POST', body: credentials, headers: cookie ? { Cookie: cookie } : {} }))
);

// The headers that the app sends with a request for the data of a user: the cookie and who it thinks it is
const sessionHeaders = async (response: Response): Promise<Record<string, string>> => {
  const { id } = await json<model.User>(response);
  return { Cookie: sessionCookie(response), [EXPECTED_USER_HEADER]: String(id) };
};

const signIn = async (app: App, credentials = user1Credentials): Promise<Record<string, string>> => (
  sessionHeaders(await send(app, routes.login, { method: 'POST', body: credentials }))
);

const signUp = async (app: App, credentials = newAccount): Promise<Record<string, string>> => (
  sessionHeaders(await send(app, routes.createAccount, { method: 'POST', body: credentials }))
);

const getMe = (app: App, cookie: string): Promise<Response> => send(app, routes.me, { headers: { Cookie: cookie } });

const logOut = (app: App, cookie?: string): Promise<Response> => (
  send(app, routes.logout, { method: 'POST', headers: cookie ? { Cookie: cookie } : {} })
);

const user1Tasks = getInitialWorkers()[0].dashboard;
const user1NovemberTasks = user1Tasks.filter(task => task.monthId === 11 && task.yearId === 2026);
const user1Tasks2026 = user1Tasks.filter(task => task.yearId === 2026);
const november = (app: App, headers: Record<string, string>): Promise<model.Dashboard[]> => (
  send(app, novemberUrl, { headers }).then((response) => json<model.Dashboard[]>(response))
);
const newTask: model.Dashboard = { id: 100, task: 'New task', monthId: 11, yearId: 2026, workedHours: [] };

// Method, path and body of every endpoint that needs a session
const protectedEndpoints: [string, string, unknown][] = [
  ['GET', novemberUrl, undefined],
  ['PUT', novemberUrl, []],
  ['GET', summaryUrl, undefined],
  ['GET', routes.years, undefined],
  ['GET', holidaysUrl, undefined],
  ['POST', routes.changePassword, passwordChange],
  ['GET', routes.me, undefined],
];

// The ones that also need to be told who the client thinks the user is
const userDataEndpoints = protectedEndpoints.filter(([, path]) => path !== routes.me && path !== holidaysUrl);

describe('app specs', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('login', () => {
    it('Should return the user, without the password, when the credentials are right', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, routes.login, { method: 'POST', body: { name: 'user1', password: 'test' } });

      // Assert
      expect(response.status).toEqual(200);
      expect(await json(response)).toEqual({ id: 1, name: 'user1' });
    });

    it('Should return null, with a 200, when the password is wrong', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, routes.login, { method: 'POST', body: { name: 'user1', password: 'wrong' } });

      // Assert
      expect(response.status).toEqual(200);
      expect(await json(response)).toBeNull();
    });
  });

  describe('sessions', () => {
    const cookieAttributes = new RegExp(`^${SESSION_COOKIE}=[^;]+; Path=/; HttpOnly; SameSite=Lax$`);

    it('Should set an HttpOnly, SameSite=Lax session cookie on login and on sign-up', async () => {
      // Arrange
      const app = createApp();

      // Act
      const login = await send(app, routes.login, { method: 'POST', body: user1Credentials });
      const created = await send(app, routes.createAccount, { method: 'POST', body: newAccount });

      // Assert
      expect(SESSION_COOKIE).toEqual('time_tracker_session');
      expect(login.headers.get('Set-Cookie')).toMatch(cookieAttributes);
      expect(created.headers.get('Set-Cookie')).toMatch(cookieAttributes);
    });

    it('Should give the user of the session on /api/me, after a login and after a sign-up', async () => {
      // Arrange
      const app = createApp();
      const loggedIn = await logIn(app);
      const signedUp = sessionCookie(await send(app, routes.createAccount, { method: 'POST', body: newAccount }));

      // Act
      const user1 = await getMe(app, loggedIn);
      const user2 = await getMe(app, signedUp);

      // Assert
      expect(user1.status).toEqual(200);
      expect(await json(user1)).toEqual({ id: 1, name: 'user1' });
      expect(await json(user2)).toEqual({ id: expect.any(Number), name: 'user2' });
    });

    it('Should renew the session on a new login: the previous one stops being valid', async () => {
      // Arrange
      const app = createApp();
      const first = await logIn(app);

      // Act
      const second = await logIn(app, user1Credentials, first);

      // Assert
      expect(second).not.toEqual(first);
      expect((await getMe(app, first)).status).toEqual(401);
      expect((await getMe(app, second)).status).toEqual(200);
    });

    it('Should renew the session on a sign-up', async () => {
      // Arrange
      const app = createApp();
      const first = await logIn(app);

      // Act
      const created = await send(app, routes.createAccount, { method: 'POST', body: newAccount, headers: { Cookie: first } });

      // Assert
      expect((await getMe(app, first)).status).toEqual(401);
      expect(await json(await getMe(app, sessionCookie(created)))).toEqual({ id: expect.any(Number), name: 'user2' });
    });

    it('Should keep the session, and set no cookie, when a login or a sign-up fails', async () => {
      // Arrange
      const app = createApp();
      const cookie = await logIn(app);
      const headers = { Cookie: cookie };

      // Act
      const login = await send(app, routes.login, { method: 'POST', body: { name: 'user1', password: 'wrong' }, headers });
      const created = await send(app, routes.createAccount, { method: 'POST', body: { name: 'user1', password: 'secret123' }, headers });

      // Assert
      expect(login.headers.get('Set-Cookie')).toBeNull();
      expect(created.headers.get('Set-Cookie')).toBeNull();
      expect((await getMe(app, cookie)).status).toEqual(200);
    });

    it('Should delete the session and the cookie on logout', async () => {
      // Arrange
      const app = createApp();
      const cookie = await logIn(app);

      // Act
      const response = await logOut(app, cookie);

      // Assert
      expect(response.status).toEqual(200);
      expect(await json(response)).toEqual(true);
      expect(response.headers.get('Set-Cookie')).toMatch(new RegExp(`^${SESSION_COOKIE}=; Max-Age=0; Path=/`));
      expect((await getMe(app, cookie)).status).toEqual(401);
    });

    it('Should log out with success a session that no longer exists, as after a restart of the mock', async () => {
      // Arrange
      // The cookie comes from another app, so this one has never heard of it
      const cookie = await logIn(createApp());
      const restarted = createApp();

      // Act
      const response = await logOut(restarted, cookie);

      // Assert
      expect(response.status).toEqual(200);
      expect(await json(response)).toEqual(true);
      expect(response.headers.get('Set-Cookie')).toContain('Max-Age=0');
    });

    it('Should log out with success without a cookie', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await logOut(app);

      // Assert
      expect(response.status).toEqual(200);
      expect(await json(response)).toEqual(true);
    });

    it('Should expire the session when a lifetime is set', async () => {
      // Arrange
      vi.useFakeTimers();
      const app = createApp({ sessionTtlMs: 5000 });
      const cookie = await logIn(app);

      // Act
      const before = await getMe(app, cookie);
      await vi.advanceTimersByTimeAsync(5000);
      const after = await getMe(app, cookie);

      // Assert
      expect(before.status).toEqual(200);
      expect(after.status).toEqual(401);
    });

    it('Should forget the sessions on a reset', async () => {
      // Arrange
      const app = createApp({ enableReset: true });
      const cookie = await logIn(app);

      // Act
      await send(app, routes.reset, { method: 'POST' });

      // Assert
      expect((await getMe(app, cookie)).status).toEqual(401);
    });

    it('Should give every app its own sessions', async () => {
      // Arrange
      const cookie = await logIn(createApp());

      // Act
      const response = await getMe(createApp(), cookie);

      // Assert
      expect(response.status).toEqual(401);
    });
  });

  describe('protected endpoints', () => {
    it.each(protectedEndpoints)('Should answer 401 on %s %s without a session', async (method, path, body) => {
      // Arrange
      const app = createApp();
      const unknown = { Cookie: `${SESSION_COOKIE}=unknown`, [EXPECTED_USER_HEADER]: '1' };

      // Act
      const without = await send(app, path, { method, body });
      const headerOnly = await send(app, path, { method, body, headers: { [EXPECTED_USER_HEADER]: '1' } });
      const unknownCookie = await send(app, path, { method, body, headers: unknown });

      // Assert
      for (const response of [without, headerOnly, unknownCookie]) {
        expect(response.status).toEqual(401);
        expect(await json(response)).toEqual({ error: SESSION_ENDED_ERROR });
        expect(response.headers.get('Set-Cookie')).toBeNull();
      }
    });

    it.each(protectedEndpoints)('Should answer 401 on %s %s with an expired session', async (method, path, body) => {
      // Arrange
      vi.useFakeTimers();
      const app = createApp({ sessionTtlMs: 5000 });
      const headers = await signIn(app);
      await vi.advanceTimersByTimeAsync(5000);

      // Act
      const response = await send(app, path, { method, body, headers });

      // Assert
      expect(response.status).toEqual(401);
    });

    it('Should protect every route that is not public, also one that does not exist', async () => {
      // Arrange
      const app = createApp();
      const publicPaths = [routes.login, routes.createAccount, routes.logout, routes.reset];
      const otherPaths = [...Object.values(routes).filter(path => !publicPaths.includes(path)), '/api/anything'];

      // Act
      const statuses = await Promise.all(otherPaths.flatMap(path => (
        ['GET', 'POST', 'PUT', 'DELETE'].map(async method => (await send(app, path, { method })).status)
      )));

      // Assert
      expect(new Set(statuses)).toEqual(new Set([401]));
    });

    it('Should answer 401 before looking at the body', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, novemberUrl, { method: 'PUT', body: { task: 'Not a list' } });

      // Assert
      expect(response.status).toEqual(401);
    });

    it('Should change nothing on a PUT or a password change without a session', async () => {
      // Arrange
      const app = createApp();

      // Act
      await send(app, novemberUrl, { method: 'PUT', body: [] });
      await send(app, routes.changePassword, { method: 'POST', body: passwordChange });
      const headers = await signIn(app);

      // Assert
      expect(await november(app, headers)).toEqual(user1NovemberTasks);
    });
  });

  describe('expected user header', () => {
    it.each(userDataEndpoints)('Should answer 409, without data, on %s %s for another user', async (method, path, body) => {
      // Arrange
      // As in a tab that shows user1 after another one logged in as user2
      const app = createApp();
      const user2 = await signUp(app);
      const headers = { ...user2, [EXPECTED_USER_HEADER]: '1' };

      // Act
      const response = await send(app, path, { method, body, headers });

      // Assert
      expect(response.status).toEqual(409);
      expect(await json(response)).toEqual({ error: OTHER_USER_ERROR });
    });

    it('Should change nothing of either user on a PUT or a password change for another user', async () => {
      // Arrange
      const app = createApp();
      const user2 = await signUp(app);
      const headers = { ...user2, [EXPECTED_USER_HEADER]: '1' };

      // Act
      await send(app, novemberUrl, { method: 'PUT', body: [newTask], headers });
      await send(app, routes.changePassword, { method: 'POST', body: { currentPassword: 'secret123', newPassword: 'other-secret' }, headers });
      const tasksOfUser2 = await november(app, user2);
      const user2Again = await send(app, routes.login, { method: 'POST', body: newAccount });
      const tasksOfUser1 = await november(app, await signIn(app));

      // Assert
      expect(tasksOfUser2).toEqual([]);
      expect(await json(user2Again)).not.toBeNull();
      expect(tasksOfUser1).toEqual(user1NovemberTasks);
    });

    it.each(userDataEndpoints)('Should answer 400 on %s %s without the header', async (method, path, body) => {
      // Arrange
      const app = createApp();
      const cookie = await logIn(app);

      // Act
      const response = await send(app, path, { method, body, headers: { Cookie: cookie } });

      // Assert
      expect(response.status).toEqual(400);
      expect(await json(response)).toEqual({ error: `The ${EXPECTED_USER_HEADER} header is required` });
    });

    it.each([routes.me, holidaysUrl])('Should not ask for the header on GET %s', async (path) => {
      // Arrange
      const app = createApp();
      const cookie = await logIn(app);

      // Act
      const response = await send(app, path, { headers: { Cookie: cookie } });

      // Assert
      expect(response.status).toEqual(200);
    });
  });

  describe('data of another user', () => {
    it('Should not be read by sending their userId', async () => {
      // Arrange
      const app = createApp();
      const headers = await signUp(app);

      // Act
      const dashboard = await send(app, `${novemberUrl}&userId=1`, { headers });
      const summary = await send(app, `${summaryUrl}&userId=1`, { headers });

      // Assert
      expect(await json(dashboard)).toEqual([]);
      expect(await json(summary)).toEqual([]);
    });

    it('Should give the years of the user of the session, whatever userId is sent', async () => {
      // Arrange
      // Two years later the lists differ: user1 has tasks from 2025 and a new account only the previous year
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2028, 5, 1));
      const app = createApp();
      const headers = await signUp(app);

      // Act
      const response = await send(app, `${routes.years}?userId=1`, { headers });

      // Assert
      expect(await json(response)).toEqual([2027, 2028]);
    });

    it('Should not be saved over by sending their userId', async () => {
      // Arrange
      const app = createApp();
      const headers = await signUp(app);

      // Act
      await send(app, `${novemberUrl}&userId=1`, { method: 'PUT', body: [newTask], headers });
      const tasksOfUser2 = await november(app, headers);
      const tasksOfUser1 = await november(app, await signIn(app));

      // Assert
      expect(tasksOfUser2).toEqual([newTask]);
      expect(tasksOfUser1).toEqual(user1NovemberTasks);
    });

    it('Should not have their password changed by sending their userId', async () => {
      // Arrange
      const app = createApp();
      const headers = await signUp(app);

      // Act
      const response = await send(app, `${routes.changePassword}?userId=1`, { method: 'POST', body: passwordChange, headers });
      const user1 = await send(app, routes.login, { method: 'POST', body: user1Credentials });

      // Assert
      // The current password is checked against the one of user2
      expect(response.status).toEqual(400);
      expect(await json(user1)).toEqual({ id: 1, name: 'user1' });
    });
  });

  describe('a user that disappears during a request', () => {
    // A reset removes the accounts created since the start, so it stands for the user being gone
    it('Should answer 401 to a PUT that was waiting', async () => {
      // Arrange
      vi.useFakeTimers();
      const app = createApp({ enableReset: true, simulation: { ...noSimulation, saveDelayMs: 5000 } });
      const headers = await signUp(app);

      // Act
      const saving = send(app, novemberUrl, { method: 'PUT', body: [newTask], headers });
      await send(app, routes.reset, { method: 'POST' });
      await vi.advanceTimersByTimeAsync(5000);
      const response = await saving;

      // Assert
      expect(response.status).toEqual(401);
      expect(await json(response)).toEqual({ error: SESSION_ENDED_ERROR });
    });

    it('Should answer 401 to a password change whose body had not arrived', async () => {
      // Arrange
      const app = createApp({ enableReset: true });
      const headers = await signUp(app);
      let sendBody = () => { };
      const body = new ReadableStream({
        start(controller) {
          sendBody = () => {
            controller.enqueue(new TextEncoder().encode(JSON.stringify(passwordChange)));
            controller.close();
          };
        },
      });
      // A streamed body needs duplex, which the DOM types don't have
      const init: RequestInit & { duplex: 'half' } = { method: 'POST', headers, body, duplex: 'half' };

      // Act
      // The session is checked before this returns, and the handler then waits for the body
      const changing = app.request(routes.changePassword, init);
      await send(app, routes.reset, { method: 'POST' });
      sendBody();
      const response = await changing;

      // Assert
      expect(response.status).toEqual(401);
      expect(await json(response)).toEqual({ error: SESSION_ENDED_ERROR });
    });
  });

  describe('create account', () => {
    it('Should create the account and let it log in', async () => {
      // Arrange
      const app = createApp();

      // Act
      const created = await send(app, routes.createAccount, { method: 'POST', body: newAccount });
      const login = await send(app, routes.login, { method: 'POST', body: newAccount });

      // Assert
      expect(created.status).toEqual(200);
      expect(await json(created)).toEqual({ id: expect.any(Number), name: 'user2' });
      expect(await json(login)).toEqual({ id: expect.any(Number), name: 'user2' });
    });

    it('Should answer 400 when a field is missing', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, routes.createAccount, { method: 'POST', body: { name: 'user2', password: '' } });

      // Assert
      expect(response.status).toEqual(400);
      expect(await json(response)).toEqual({ error: 'Name and password are required' });
    });

    it('Should answer 400 when the password is shorter than 8 characters', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, routes.createAccount, { method: 'POST', body: { name: 'user2', password: 'secret1' } });

      // Assert
      expect(response.status).toEqual(400);
      expect(await json(response)).toEqual({ error: 'Password must have at least 8 characters' });
    });

    it('Should answer 409 when the user already exists', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, routes.createAccount, { method: 'POST', body: { name: 'user1', password: 'secret123' } });

      // Assert
      expect(response.status).toEqual(409);
      expect(await json(response)).toEqual({ error: 'User already exists' });
    });
  });

  describe('dashboard', () => {
    it('Should return the tasks of the user for the month of the query', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);

      // Act
      const response = await send(app, novemberUrl, { headers });

      // Assert
      expect(await json(response)).toEqual(user1NovemberTasks);
    });

    it('Should return an empty list for a month without tasks', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);

      // Act
      const response = await send(app, `${routes.baseUrl}?monthId=6&yearId=2030`, { headers });

      // Assert
      expect(await json(response)).toEqual([]);
    });

    it('Should replace the tasks of the month on a PUT and leave the rest of the year as it was', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);

      // Act
      const response = await send(app, novemberUrl, { method: 'PUT', body: [newTask], headers });
      const saved = await november(app, headers);
      const year = await json<model.Dashboard[]>(await send(app, summaryUrl, { headers }));

      // Assert
      expect(await json(response)).toEqual(true);
      expect(saved).toEqual([newTask]);
      expect(year.filter(task => task.monthId !== 11)).toEqual(user1Tasks2026.filter(task => task.monthId !== 11));
    });

    it('Should delete every task of the month when the PUT has an empty list', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);

      // Act
      await send(app, novemberUrl, { method: 'PUT', body: [], headers });

      // Assert
      expect(await november(app, headers)).toEqual([]);
    });

    it('Should answer 400 and change nothing when a task belongs to another month', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);
      const taskOfDecember: model.Dashboard = { id: 100, task: 'Other month', monthId: 12, yearId: 2026, workedHours: [] };

      // Act
      const response = await send(app, novemberUrl, { method: 'PUT', body: [taskOfDecember], headers });

      // Assert
      expect(response.status).toEqual(400);
      expect(await json(response)).toEqual({ error: 'Every task must belong to month 11 of 2026' });
      expect(await november(app, headers)).toEqual(user1NovemberTasks);
    });

    it('Should answer 400 and change nothing when the body is not a list', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);

      // Act
      const response = await send(app, novemberUrl, { method: 'PUT', body: { task: 'Not a list' }, headers });

      // Assert
      expect(response.status).toEqual(400);
      expect(await november(app, headers)).toEqual(user1NovemberTasks);
    });
  });

  describe('summary', () => {
    it('Should return every task of the user in the year', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);

      // Act
      const response = await send(app, summaryUrl, { headers });

      // Assert
      expect(await json(response)).toEqual(user1Tasks2026);
    });

    it.each([
      ['yearId', routes.summary],
      ['a yearId that is not an integer', `${routes.summary}?yearId=2026.5`],
    ])('Should answer 400 without %s', async (_name, path) => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);

      // Act
      const response = await send(app, path, { headers });

      // Assert
      expect(response.status).toEqual(400);
      expect(await json(response)).toEqual({ error: 'yearId is required' });
    });
  });

  describe('years', () => {
    it('Should return the years from the first one with tasks to the current one, in ascending order', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);
      const currentYear = new Date().getFullYear();

      // Act
      const response = await send(app, routes.years, { headers });
      const years = await json<number[]>(response);

      // Assert
      expect(years).toContain(2025);
      expect(years).toContain(2026);
      expect(years).toContain(currentYear);
      expect(years).toEqual([...years].sort((a, b) => a - b));
    });
  });

  describe('holidays', () => {
    it('Should return the national holidays of the year', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);

      // Act
      const response = await send(app, holidaysUrl, { headers });

      // Assert
      expect(response.status).toEqual(200);
      expect(await json(response)).toEqual(getHolidays(2026));
    });

    it('Should answer 404, not an empty list, for a year without a list', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);

      // Act
      const response = await send(app, `${routes.holidays}?yearId=2030`, { headers });

      // Assert
      expect(response.status).toEqual(404);
      expect(await json(response)).toEqual({ error: 'No holidays published for 2030' });
    });

    it('Should answer 400 when the yearId is missing or is not an integer', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);

      // Act
      const missing = await send(app, routes.holidays, { headers });
      const notAnInteger = await send(app, `${routes.holidays}?yearId=abc`, { headers });

      // Assert
      expect(missing.status).toEqual(400);
      expect(notAnInteger.status).toEqual(400);
    });
  });

  describe('change password', () => {
    it('Should change the password: the new one logs in and the old one does not', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);

      // Act
      const response = await send(app, routes.changePassword, { method: 'POST', body: passwordChange, headers });
      const withOld = await send(app, routes.login, { method: 'POST', body: { name: 'user1', password: 'test' } });
      const withNew = await send(app, routes.login, { method: 'POST', body: { name: 'user1', password: 'secret123' } });

      // Assert
      expect(await json(response)).toEqual(true);
      expect(await json(withOld)).toBeNull();
      expect(await json(withNew)).toEqual({ id: 1, name: 'user1' });
    });

    it('Should answer 400, and change nothing, when the current password is wrong', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);
      const change = { currentPassword: 'wrong', newPassword: 'secret123' };

      // Act
      const response = await send(app, routes.changePassword, { method: 'POST', body: change, headers });
      const withOld = await send(app, routes.login, { method: 'POST', body: { name: 'user1', password: 'test' } });

      // Assert
      expect(response.status).toEqual(400);
      expect(await json(response)).toEqual({ error: 'Current password is wrong' });
      expect(await json(withOld)).toEqual({ id: 1, name: 'user1' });
    });

    it('Should answer 400 when the new password is too short', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);
      const change = { currentPassword: 'test', newPassword: 'short' };

      // Act
      const response = await send(app, routes.changePassword, { method: 'POST', body: change, headers });

      // Assert
      expect(response.status).toEqual(400);
      expect(await json(response)).toEqual({ error: 'New password must have at least 8 characters' });
    });

    it('Should answer 400 when a password is missing', async () => {
      // Arrange
      const app = createApp();
      const headers = await signIn(app);

      // Act
      const response = await send(app, routes.changePassword, { method: 'POST', body: { currentPassword: 'test' }, headers });

      // Assert
      expect(response.status).toEqual(400);
    });
  });

  describe('reset', () => {
    it('Should not have the route unless it is enabled', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, routes.reset, { method: 'POST' });

      // Assert
      expect(response.status).toEqual(404);
    });

    it('Should put the data back as it was when the app was created', async () => {
      // Arrange
      const app = createApp({ enableReset: true });
      await send(app, routes.createAccount, { method: 'POST', body: newAccount });
      await send(app, novemberUrl, { method: 'PUT', body: [], headers: await signIn(app) });

      // Act
      const response = await send(app, routes.reset, { method: 'POST' });
      const tasks = await november(app, await signIn(app));
      const login = await send(app, routes.login, { method: 'POST', body: newAccount });

      // Assert
      expect(await json(response)).toEqual(true);
      expect(tasks).toEqual(user1NovemberTasks);
      expect(await json(login)).toBeNull();
    });
  });

  describe('createApp', () => {
    it('Should give every app its own data', async () => {
      // Arrange
      const first = createApp();
      const second = createApp();

      // Act
      await send(first, novemberUrl, { method: 'PUT', body: [], headers: await signIn(first) });
      const novemberOfSecond = await november(second, await signIn(second));

      // Assert
      expect(novemberOfSecond).toEqual(user1NovemberTasks);
    });
  });

  describe('simulation', () => {
    it('Should fail GET /api/dashboard, and only that, with a JSON error', async () => {
      // Arrange
      vi.spyOn(Math, 'random').mockReturnValue(0.5);
      const app = createApp({ simulation: { ...noSimulation, failRate: 1 } });
      const headers = await signIn(app);

      // Act
      const failed = await send(app, novemberUrl, { headers });
      const years = await send(app, routes.years, { headers });
      const saved = await send(app, novemberUrl, { method: 'PUT', body: [], headers });

      // Assert
      expect(failed.status).toEqual(500);
      expect(await json(failed)).toEqual({ error: 'Simulated failure' });
      expect(years.status).toEqual(200);
      expect(await json(saved)).toEqual(true);
    });

    it('Should keep the data of the PUT until its wait is over, so a GET sent meanwhile sees the old month', async () => {
      // Arrange
      vi.useFakeTimers();
      const app = createApp({ simulation: { ...noSimulation, saveDelayMs: 5000 } });
      const headers = await signIn(app);

      // Act
      const saving = send(app, novemberUrl, { method: 'PUT', body: [], headers });
      const meanwhile = await november(app, headers);
      await vi.advanceTimersByTimeAsync(5000);
      const saved = await saving;
      const afterwards = await november(app, headers);

      // Assert
      expect(meanwhile).toEqual(user1NovemberTasks);
      expect(await json(saved)).toEqual(true);
      expect(afterwards).toEqual([]);
    });

    it('Should delay the requests of /api/*', async () => {
      // Arrange
      vi.useFakeTimers();
      vi.spyOn(Math, 'random').mockReturnValue(1);
      const app = createApp({ simulation: { ...noSimulation, maxDelayMs: 10_000 } });
      let isAnswered = false;

      // Act
      // The logout, which is public: a login to get a session would be delayed too
      const pending = logOut(app).then((response) => {
        isAnswered = true;
        return response;
      });
      await vi.advanceTimersByTimeAsync(9999);
      const isAnsweredBeforeTheDelay = isAnswered;
      await vi.advanceTimersByTimeAsync(1);
      const response = await pending;

      // Assert
      expect(isAnsweredBeforeTheDelay).toEqual(false);
      expect(response.status).toEqual(200);
    });
  });
});
