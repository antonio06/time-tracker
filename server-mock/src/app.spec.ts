import type { Hono } from 'hono';
import { createApp, SESSION_COOKIE } from './app';
import { noSimulation } from './simulation';
import { getInitialWorkers } from './mock-data';
import { getHolidays } from './holidays';
import { routes } from './routes';
import type * as model from './api-model';

// The app is called in memory with app.request(): no port is opened. Every test creates its own app,
// and so its own data
interface SendOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

// async: app.request() is typed as Response | Promise<Response>
const send = async (app: Hono, path: string, { method = 'GET', body, headers }: SendOptions = {}): Promise<Response> => (
  app.request(path, {
    method,
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
);

const json = async <T>(response: Response): Promise<T> => (await response.json()) as T;

const novemberUrl = `${routes.baseUrl}?userId=1&monthId=11&yearId=2026`;
const summaryUrl = `${routes.summary}?userId=1&yearId=2026`;
const newAccount = { name: 'user2', password: 'secret123' };

const user1Credentials = { name: 'user1', password: 'test' };

// What a browser would send back after this response: the "name=value" of the session cookie
const sessionCookie = (response: Response): string => (
  response.headers.get('Set-Cookie')?.split(';')[0] ?? ''
);

const logIn = async (app: Hono, credentials = user1Credentials, cookie?: string): Promise<string> => (
  sessionCookie(await send(app, routes.login, { method: 'POST', body: credentials, headers: cookie ? { Cookie: cookie } : {} }))
);

const getMe = (app: Hono, cookie: string): Promise<Response> => send(app, routes.me, { headers: { Cookie: cookie } });

const logOut = (app: Hono, cookie?: string): Promise<Response> => (
  send(app, routes.logout, { method: 'POST', headers: cookie ? { Cookie: cookie } : {} })
);

const user1Tasks = getInitialWorkers()[0].dashboard;
const user1NovemberTasks = user1Tasks.filter(task => task.monthId === 11 && task.yearId === 2026);
const user1Tasks2026 = user1Tasks.filter(task => task.yearId === 2026);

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

    it('Should answer 401 on /api/me without a cookie or with an unknown one', async () => {
      // Arrange
      const app = createApp();

      // Act
      const without = await send(app, routes.me);
      const unknown = await getMe(app, `${SESSION_COOKIE}=unknown`);

      // Assert
      expect(without.status).toEqual(401);
      expect(await json(without)).toEqual({ error: 'No session' });
      expect(unknown.status).toEqual(401);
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

      // Act
      const response = await send(app, novemberUrl);

      // Assert
      expect(await json(response)).toEqual(user1NovemberTasks);
    });

    it('Should return an empty list for a month without tasks and for a user that does not exist', async () => {
      // Arrange
      const app = createApp();

      // Act
      const emptyMonth = await send(app, `${routes.baseUrl}?userId=1&monthId=6&yearId=2030`);
      const unknownUser = await send(app, `${routes.baseUrl}?userId=999&monthId=11&yearId=2026`);

      // Assert
      expect(await json(emptyMonth)).toEqual([]);
      expect(await json(unknownUser)).toEqual([]);
    });

    it('Should replace the tasks of the month on a PUT and leave the rest of the year as it was', async () => {
      // Arrange
      const app = createApp();
      const newTask: model.Dashboard = { id: 100, task: 'New task', monthId: 11, yearId: 2026, workedHours: [] };

      // Act
      const response = await send(app, novemberUrl, { method: 'PUT', body: [newTask] });
      const november = await json(await send(app, novemberUrl));
      const year = await json<model.Dashboard[]>(await send(app, summaryUrl));

      // Assert
      expect(await json(response)).toEqual(true);
      expect(november).toEqual([newTask]);
      expect(year.filter(task => task.monthId !== 11)).toEqual(user1Tasks2026.filter(task => task.monthId !== 11));
    });

    it('Should delete every task of the month when the PUT has an empty list', async () => {
      // Arrange
      const app = createApp();

      // Act
      await send(app, novemberUrl, { method: 'PUT', body: [] });
      const november = await json(await send(app, novemberUrl));

      // Assert
      expect(november).toEqual([]);
    });

    it('Should answer 400 and change nothing when a task belongs to another month', async () => {
      // Arrange
      const app = createApp();
      const taskOfDecember: model.Dashboard = { id: 100, task: 'Other month', monthId: 12, yearId: 2026, workedHours: [] };

      // Act
      const response = await send(app, novemberUrl, { method: 'PUT', body: [taskOfDecember] });
      const november = await json(await send(app, novemberUrl));

      // Assert
      expect(response.status).toEqual(400);
      expect(await json(response)).toEqual({ error: 'Every task must belong to month 11 of 2026' });
      expect(november).toEqual(user1NovemberTasks);
    });

    it('Should answer 400 and change nothing when the body is not a list', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, novemberUrl, { method: 'PUT', body: { task: 'Not a list' } });
      const november = await json(await send(app, novemberUrl));

      // Assert
      expect(response.status).toEqual(400);
      expect(november).toEqual(user1NovemberTasks);
    });

    it('Should answer false when the user of the PUT does not exist', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, `${routes.baseUrl}?userId=999&monthId=11&yearId=2026`, { method: 'PUT', body: [] });

      // Assert
      expect(response.status).toEqual(200);
      expect(await json(response)).toEqual(false);
    });
  });

  describe('summary', () => {
    it('Should return every task of the user in the year', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, summaryUrl);

      // Assert
      expect(await json(response)).toEqual(user1Tasks2026);
    });

    it.each([
      ['userId', `${routes.summary}?yearId=2026`],
      ['yearId', `${routes.summary}?userId=1`],
      ['a userId that is not an integer', `${routes.summary}?userId=abc&yearId=2026`],
      ['a yearId that is not an integer', `${routes.summary}?userId=1&yearId=2026.5`],
    ])('Should answer 400 without %s', async (_name, path) => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, path);

      // Assert
      expect(response.status).toEqual(400);
      expect(await json(response)).toEqual({ error: 'yearId and userId are required' });
    });
  });

  describe('years', () => {
    it('Should return the years from the first one with tasks to the current one, in ascending order', async () => {
      // Arrange
      const app = createApp();
      const currentYear = new Date().getFullYear();

      // Act
      const response = await send(app, `${routes.years}?userId=1`);
      const years = await json<number[]>(response);

      // Assert
      expect(years).toContain(2025);
      expect(years).toContain(2026);
      expect(years).toContain(currentYear);
      expect(years).toEqual([...years].sort((a, b) => a - b));
    });

    it('Should answer 400 without a userId', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, routes.years);

      // Assert
      expect(response.status).toEqual(400);
      expect(await json(response)).toEqual({ error: 'userId is required' });
    });
  });

  describe('holidays', () => {
    it('Should return the national holidays of the year', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, `${routes.holidays}?yearId=2026`);

      // Assert
      expect(response.status).toEqual(200);
      expect(await json(response)).toEqual(getHolidays(2026));
    });

    it('Should answer 404, not an empty list, for a year without a list', async () => {
      // Arrange
      const app = createApp();

      // Act
      const response = await send(app, `${routes.holidays}?yearId=2030`);

      // Assert
      expect(response.status).toEqual(404);
      expect(await json(response)).toEqual({ error: 'No holidays published for 2030' });
    });

    it('Should answer 400 when the yearId is missing or is not an integer', async () => {
      // Arrange
      const app = createApp();

      // Act
      const missing = await send(app, routes.holidays);
      const notAnInteger = await send(app, `${routes.holidays}?yearId=abc`);

      // Assert
      expect(missing.status).toEqual(400);
      expect(notAnInteger.status).toEqual(400);
    });
  });

  describe('change password', () => {
    const changePasswordUrl = `${routes.changePassword}?userId=1`;

    it('Should change the password: the new one logs in and the old one does not', async () => {
      // Arrange
      const app = createApp();
      const change = { currentPassword: 'test', newPassword: 'secret123' };

      // Act
      const response = await send(app, changePasswordUrl, { method: 'POST', body: change });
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
      const change = { currentPassword: 'wrong', newPassword: 'secret123' };

      // Act
      const response = await send(app, changePasswordUrl, { method: 'POST', body: change });
      const withOld = await send(app, routes.login, { method: 'POST', body: { name: 'user1', password: 'test' } });

      // Assert
      expect(response.status).toEqual(400);
      expect(await json(response)).toEqual({ error: 'Current password is wrong' });
      expect(await json(withOld)).toEqual({ id: 1, name: 'user1' });
    });

    it('Should answer 400 when the new password is too short', async () => {
      // Arrange
      const app = createApp();
      const change = { currentPassword: 'test', newPassword: 'short' };

      // Act
      const response = await send(app, changePasswordUrl, { method: 'POST', body: change });

      // Assert
      expect(response.status).toEqual(400);
      expect(await json(response)).toEqual({ error: 'New password must have at least 8 characters' });
    });

    it('Should answer 400 without a userId and when a password is missing', async () => {
      // Arrange
      const app = createApp();
      const change = { currentPassword: 'test', newPassword: 'secret123' };

      // Act
      const withoutUser = await send(app, routes.changePassword, { method: 'POST', body: change });
      const withoutPassword = await send(app, changePasswordUrl, { method: 'POST', body: { currentPassword: 'test' } });

      // Assert
      expect(withoutUser.status).toEqual(400);
      expect(withoutPassword.status).toEqual(400);
    });

    it('Should answer 404 when the user does not exist', async () => {
      // Arrange
      const app = createApp();
      const change = { currentPassword: 'test', newPassword: 'secret123' };

      // Act
      const response = await send(app, `${routes.changePassword}?userId=999`, { method: 'POST', body: change });

      // Assert
      expect(response.status).toEqual(404);
      expect(await json(response)).toEqual({ error: 'User not found' });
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
      await send(app, novemberUrl, { method: 'PUT', body: [] });

      // Act
      const response = await send(app, routes.reset, { method: 'POST' });
      const november = await json(await send(app, novemberUrl));
      const login = await send(app, routes.login, { method: 'POST', body: newAccount });

      // Assert
      expect(await json(response)).toEqual(true);
      expect(november).toEqual(user1NovemberTasks);
      expect(await json(login)).toBeNull();
    });
  });

  describe('createApp', () => {
    it('Should give every app its own data', async () => {
      // Arrange
      const first = createApp();
      const second = createApp();

      // Act
      await send(first, novemberUrl, { method: 'PUT', body: [] });
      const novemberOfSecond = await json(await send(second, novemberUrl));

      // Assert
      expect(novemberOfSecond).toEqual(user1NovemberTasks);
    });
  });

  describe('simulation', () => {
    it('Should fail GET /api/dashboard, and only that, with a JSON error', async () => {
      // Arrange
      vi.spyOn(Math, 'random').mockReturnValue(0.5);
      const app = createApp({ simulation: { ...noSimulation, failRate: 1 } });

      // Act
      const failed = await send(app, novemberUrl);
      const years = await send(app, `${routes.years}?userId=1`);
      const saved = await send(app, novemberUrl, { method: 'PUT', body: [] });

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

      // Act
      const saving = send(app, novemberUrl, { method: 'PUT', body: [] });
      const meanwhile = await json(await send(app, novemberUrl));
      await vi.advanceTimersByTimeAsync(5000);
      const saved = await saving;
      const afterwards = await json(await send(app, novemberUrl));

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
      const pending = send(app, `${routes.years}?userId=1`).then((response) => {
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
