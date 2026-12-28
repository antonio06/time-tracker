import * as model from './api-model';
import { readJsonResponse } from '@/common/helpers';

const meUrl = '/api/me';
const logoutUrl = '/api/logout';

// Without it a request that never answers would leave the page checking the session, or logging out, for good
const SESSION_TIMEOUT_MS = 15_000;

// The user of the session cookie, or null without a valid session. Anything else (network, 500) rejects:
// it doesn't say whether there is a session
export const getMeMock = async (): Promise<model.User | null> => {
  const response = await fetch(meUrl, { signal: AbortSignal.timeout(SESSION_TIMEOUT_MS) });

  return response.status === 401 ? null : readJsonResponse<model.User>(response);
};

export const logoutMock = async (): Promise<boolean> => {
  const response = await fetch(logoutUrl, { method: 'POST', signal: AbortSignal.timeout(SESSION_TIMEOUT_MS) });

  return readJsonResponse<boolean>(response);
};
