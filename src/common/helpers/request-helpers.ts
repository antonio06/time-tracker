export interface LatestRequestTracker {
  // Registers a new request and returns a function that tells whether it is still the latest one
  start: () => () => boolean;
  // Makes every pending request stale (e.g. when the parameters change or the page unmounts)
  invalidate: () => void;
}

// fetch only rejects on network errors, so an HTTP error has to be turned into one. Otherwise its
// body is taken for data: an error object is truthy, and a rejected save would look saved
export const readJsonResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? `Status ${response.status}`);
  }
  return response.json();
};

// For every request with data of a user. The server takes the user from the session cookie, not from this:
// it only rejects the request if the session is of someone else, after a login in another tab of the browser
export const getSessionHeaders = (userId: number): Record<string, string> => ({
  'X-Expected-User-Id': String(userId),
});

// True when an AbortSignal.timeout() fired. Aborting only cuts the wait of the client: it does not
// say whether the server handled the request, so the caller can't take it for a success or a failure
export const isTimeoutError = (error: unknown): boolean => (
  error instanceof DOMException && error.name === 'TimeoutError'
);

// Lets a page ignore the responses of old requests, whatever order they arrive in:
// only the response of the latest started request is applied
export const createLatestRequestTracker = (): LatestRequestTracker => {
  let latest = 0;

  return {
    start: () => {
      const id = ++latest;
      return () => id === latest;
    },
    invalidate: () => {
      latest++;
    },
  };
};
