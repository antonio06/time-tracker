import { changePasswordMock } from './api-mock';

describe('change password api mock specs', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('Should post the passwords with the expected user in a header, not in the URL', async () => {
    // Arrange
    const fetchMock = vi.fn().mockResolvedValue(new Response('true', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const passwordChange = { currentPassword: 'test', newPassword: 'secret123' };

    // Act
    await changePasswordMock(7, passwordChange);

    // Assert
    expect(fetchMock).toHaveBeenCalledWith('/api/change-password', {
      method: 'POST',
      headers: { 'X-Expected-User-Id': '7', 'Content-Type': 'application/json' },
      body: JSON.stringify(passwordChange),
    });
  });
});
