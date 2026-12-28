import { getMeMock, logoutMock } from './api-mock';

const answerWith = (status: number, body: unknown) => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

describe('session api mock specs', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('getMeMock', () => {
    it('Should return the user of the session', async () => {
      // Arrange
      answerWith(200, { id: 1, name: 'user1' });

      // Act
      const result = await getMeMock();

      // Assert
      expect(result).toEqual({ id: 1, name: 'user1' });
    });

    it('Should return null on a 401: there is no session', async () => {
      // Arrange
      answerWith(401, { error: 'No session' });

      // Act
      const result = await getMeMock();

      // Assert
      expect(result).toBeNull();
    });

    it('Should reject any other error, which says nothing about the session', async () => {
      // Arrange
      answerWith(500, { error: 'Boom' });

      // Act
      const result = getMeMock();

      // Assert
      await expect(result).rejects.toThrow('Boom');
    });
  });

  describe('logoutMock', () => {
    it('Should ask the server to log out with a POST', async () => {
      // Arrange
      const fetchMock = answerWith(200, true);

      // Act
      const result = await logoutMock();

      // Assert
      expect(result).toEqual(true);
      expect(fetchMock).toHaveBeenCalledWith('/api/logout', expect.objectContaining({ method: 'POST' }));
    });

    it('Should reject when the server could not log out', async () => {
      // Arrange
      answerWith(500, null);

      // Act
      const result = logoutMock();

      // Assert
      await expect(result).rejects.toThrow('Status 500');
    });
  });
});
