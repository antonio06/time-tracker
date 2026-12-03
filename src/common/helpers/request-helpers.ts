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
