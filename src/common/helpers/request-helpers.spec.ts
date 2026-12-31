import { createLatestRequestTracker, getSessionHeaders, isTimeoutError, readJsonResponse } from './request-helpers';

describe('request helpers specs', () => {
  describe('getSessionHeaders', () => {
    it('Should say which user the client expects the session to be of', () => {
      // Arrange
      const userId = 7;

      // Act
      const result = getSessionHeaders(userId);

      // Assert
      expect(result).toEqual({ 'X-Expected-User-Id': '7' });
    });
  });

  describe('isTimeoutError', () => {
    it('Should recognize the reason of an AbortSignal.timeout that fired', async () => {
      // Arrange
      const signal = AbortSignal.timeout(1);
      await new Promise((resolve) => setTimeout(resolve, 20));

      // Act
      const result = isTimeoutError(signal.reason);

      // Assert
      expect(result).toBe(true);
    });

    it('Should not take an abort made on purpose for a timeout', () => {
      // Arrange
      const controller = new AbortController();
      controller.abort();

      // Act
      const result = isTimeoutError(controller.signal.reason);

      // Assert
      expect(result).toBe(false);
    });

    it('Should not take a network error, an HTTP error or something that is not an error for a timeout', () => {
      // Arrange
      const others = [new TypeError('Failed to fetch'), new Error('Status 500'), 'TimeoutError', null, undefined];

      // Act
      const result = others.map(isTimeoutError);

      // Assert
      expect(result).toEqual([false, false, false, false, false]);
    });
  });

  describe('readJsonResponse', () => {
    it('Should return the parsed body of a successful response', async () => {
      // Arrange
      const response = new Response(JSON.stringify([{ id: 1 }]), { status: 200 });

      // Act
      const result = await readJsonResponse(response);

      // Assert
      expect(result).toEqual([{ id: 1 }]);
    });

    it('Should reject with the error of the body when the status is an HTTP error', async () => {
      // Arrange
      const response = new Response(JSON.stringify({ error: 'Every task must belong to month 12 of 2026' }), { status: 400 });

      // Act
      const result = readJsonResponse(response);

      // Assert
      await expect(result).rejects.toThrow('Every task must belong to month 12 of 2026');
    });

    it('Should reject with the status when the body of an HTTP error is not JSON', async () => {
      // Arrange
      const response = new Response('Internal Server Error', { status: 500 });

      // Act
      const result = readJsonResponse(response);

      // Assert
      await expect(result).rejects.toThrow('Status 500');
    });

    it('Should reject with the status when the body of an HTTP error has no error message', async () => {
      // Arrange
      const response = new Response(JSON.stringify(false), { status: 404 });

      // Act
      const result = readJsonResponse(response);

      // Assert
      await expect(result).rejects.toThrow('Status 404');
    });
  });

  describe('createLatestRequestTracker', () => {
    it('Should consider a single request as the latest one', () => {
      // Arrange
      const tracker = createLatestRequestTracker();

      // Act
      const isLatest = tracker.start();

      // Assert
      expect(isLatest()).toBe(true);
    });

    it('Should make the previous request stale when a new one starts', () => {
      // Arrange
      const tracker = createLatestRequestTracker();
      const isFirstLatest = tracker.start();

      // Act
      const isSecondLatest = tracker.start();

      // Assert
      expect(isFirstLatest()).toBe(false);
      expect(isSecondLatest()).toBe(true);
    });

    it('Should keep only the latest request when the responses arrive out of order', async () => {
      // Arrange
      const tracker = createLatestRequestTracker();
      const applied: string[] = [];
      const load = (response: Promise<string>) => {
        const isLatest = tracker.start();
        return response.then((value) => {
          if (isLatest()) {
            applied.push(value);
          }
        });
      };

      let resolveFirst!: (value: string) => void;
      let resolveSecond!: (value: string) => void;
      const first = load(new Promise<string>((resolve) => { resolveFirst = resolve; }));
      const second = load(new Promise<string>((resolve) => { resolveSecond = resolve; }));

      // Act: the newest response arrives first and the oldest one arrives last
      resolveSecond('November');
      resolveFirst('December');
      await Promise.all([first, second]);

      // Assert
      expect(applied).toEqual(['November']);
    });

    it('Should make the pending request stale when invalidated', () => {
      // Arrange
      const tracker = createLatestRequestTracker();
      const isLatest = tracker.start();

      // Act
      tracker.invalidate();

      // Assert
      expect(isLatest()).toBe(false);
    });

    it('Should consider a request started after invalidating as the latest one', () => {
      // Arrange
      const tracker = createLatestRequestTracker();
      const isStale = tracker.start();
      tracker.invalidate();

      // Act
      const isLatest = tracker.start();

      // Assert
      expect(isStale()).toBe(false);
      expect(isLatest()).toBe(true);
    });

    it('Should not affect the requests of another tracker', () => {
      // Arrange
      const tracker = createLatestRequestTracker();
      const otherTracker = createLatestRequestTracker();
      const isLatest = tracker.start();

      // Act
      otherTracker.start();
      otherTracker.invalidate();

      // Assert
      expect(isLatest()).toBe(true);
    });

    it('Should return the same answer when it is checked several times', () => {
      // Arrange
      const tracker = createLatestRequestTracker();
      const isFirstLatest = tracker.start();
      const isSecondLatest = tracker.start();

      // Act
      const firstAnswers = [isFirstLatest(), isFirstLatest(), isFirstLatest()];
      const secondAnswers = [isSecondLatest(), isSecondLatest(), isSecondLatest()];

      // Assert
      expect(firstAnswers).toEqual([false, false, false]);
      expect(secondAnswers).toEqual([true, true, true]);
    });
  });
});
