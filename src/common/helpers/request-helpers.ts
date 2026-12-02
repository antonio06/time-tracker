export interface LatestRequestTracker {
  // Registers a new request and returns a function that tells whether it is still the latest one
  start: () => () => boolean;
  // Makes every pending request stale (e.g. when the parameters change or the page unmounts)
  invalidate: () => void;
}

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
