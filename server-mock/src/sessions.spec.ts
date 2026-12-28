import { createSessionStore, readSessionTtl } from './sessions';

describe('sessions specs', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('createSessionStore', () => {
    it('Should give the user of a session by its token', () => {
      // Arrange
      const sessions = createSessionStore(0);

      // Act
      const token = sessions.create(1);

      // Assert
      expect(sessions.getUserId(token)).toEqual(1);
      expect(sessions.getUserId('unknown')).toBeUndefined();
    });

    it('Should give every session its own token, also for the same user', () => {
      // Arrange
      const sessions = createSessionStore(0);

      // Act
      const first = sessions.create(1);
      const second = sessions.create(1);

      // Assert
      expect(first).not.toEqual(second);
    });

    it('Should forget a deleted session and keep the others', () => {
      // Arrange
      const sessions = createSessionStore(0);
      const deleted = sessions.create(1);
      const kept = sessions.create(2);

      // Act
      sessions.delete(deleted);

      // Assert
      expect(sessions.getUserId(deleted)).toBeUndefined();
      expect(sessions.getUserId(kept)).toEqual(2);
    });

    it('Should forget every session when cleared', () => {
      // Arrange
      const sessions = createSessionStore(0);
      const token = sessions.create(1);

      // Act
      sessions.clear();

      // Assert
      expect(sessions.getUserId(token)).toBeUndefined();
    });

    it('Should never expire a session without a lifetime', () => {
      // Arrange
      vi.useFakeTimers();
      const sessions = createSessionStore(0);
      const token = sessions.create(1);

      // Act
      vi.advanceTimersByTime(365 * 24 * 60 * 60 * 1000);

      // Assert
      expect(sessions.getUserId(token)).toEqual(1);
    });

    it('Should expire a session when its lifetime is over, however much it was used', () => {
      // Arrange
      vi.useFakeTimers();
      const sessions = createSessionStore(1000);
      const token = sessions.create(1);

      // Act
      vi.advanceTimersByTime(999);
      const justBefore = sessions.getUserId(token);
      vi.advanceTimersByTime(1);
      const justAfter = sessions.getUserId(token);

      // Assert
      expect(justBefore).toEqual(1);
      expect(justAfter).toBeUndefined();
    });
  });

  describe('readSessionTtl', () => {
    it('Should read the lifetime of MOCK_SESSION_TTL_MS', () => {
      // Arrange
      const env = { MOCK_SESSION_TTL_MS: '5000' };

      // Act
      const result = readSessionTtl(env);

      // Assert
      expect(result).toEqual(5000);
    });

    it.each([undefined, '', 'abc', '0', '-5'])('Should leave it off with %s', (value) => {
      // Arrange
      const env = { MOCK_SESSION_TTL_MS: value };

      // Act
      const result = readSessionTtl(env);

      // Assert
      expect(result).toEqual(0);
    });
  });
});
