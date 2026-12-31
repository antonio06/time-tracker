import type { Context, MiddlewareHandler } from 'hono';
import { routes } from './routes';

// The user the client believes it is logged in as. It never selects any data, which always belong to the
// user of the session: it only lets a request be rejected. The cookie is shared by every tab of the browser,
// so another tab can log in as someone else, and this one would then read or save over their data
export const EXPECTED_USER_HEADER = 'X-Expected-User-Id';

// What the middleware leaves in the context of a protected request
export interface AppEnv {
  Variables: { userId: number };
}

// Both say what to do: the app shows them in its alerts. Logging in again in another tab keeps the unsaved
// changes of this one, which reloading would lose
export const SESSION_ENDED_ERROR = 'Your session has ended. Log in again in another tab, then retry';
export const OTHER_USER_ERROR = 'This browser is logged in as another user. Log in again in another tab, then retry';

// Every endpoint under /api needs a session and the header, also the ones added later, unless it is in one
// of these two lists. The method and the path have to match exactly.
// The reset is always here: when it is not enabled there is no route, and it is still a 404
const publicEndpoints = new Set([
  `POST ${routes.login}`,
  `POST ${routes.createAccount}`,
  `POST ${routes.logout}`,
  `POST ${routes.reset}`,
]);

// These need a session, but not the header: /api/me is how the client learns who the user is, and the
// holidays are not data of any user
const endpointsWithoutExpectedUser = new Set([
  `GET ${routes.me}`,
  `GET ${routes.holidays}`,
]);

// Also for a handler that no longer finds the user of the session, which can happen after any wait
export const answerSessionEnded = (context: Context) => context.json({ error: SESSION_ENDED_ERROR }, 401);

export const createRequireSession = (
  getSessionUserId: (context: Context) => number | undefined,
): MiddlewareHandler<AppEnv> => async (context, next) => {
  const endpoint = `${context.req.method} ${context.req.path}`;
  if (publicEndpoints.has(endpoint)) {
    return next();
  }

  // The cookie is not deleted: a late 401 would delete the one of a newer login
  const userId = getSessionUserId(context);
  if (userId === undefined) {
    return answerSessionEnded(context);
  }

  const expectedUserId = context.req.header(EXPECTED_USER_HEADER);
  if (expectedUserId === undefined) {
    if (!endpointsWithoutExpectedUser.has(endpoint)) {
      return context.json({ error: `The ${EXPECTED_USER_HEADER} header is required` }, 400);
    }
  } else if (expectedUserId !== String(userId)) {
    return context.json({ error: OTHER_USER_ERROR }, 409);
  }

  context.set('userId', userId);
  await next();
};
