import { getYearTaskListMock } from './api-mock';

describe('yearly summary api mock specs', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('Should ask for the year with the expected user in a header, not in the URL', async () => {
    // Arrange
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    // Act
    await getYearTaskListMock(2026, 7);

    // Assert
    expect(fetchMock).toHaveBeenCalledWith('/api/summary?yearId=2026', { headers: { 'X-Expected-User-Id': '7' } });
  });
});
