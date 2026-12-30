import { getHolidaysMock, getTrackerListMock, getYearsMock, saveDashboardMock } from './api-mock';

const answerWith = (body: unknown) => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

const sessionHeaders = { 'X-Expected-User-Id': '7' };

describe('time tracker api mock specs', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('Should ask for the years with the expected user in a header, not in the URL', async () => {
    // Arrange
    const fetchMock = answerWith([2025, 2026]);

    // Act
    await getYearsMock(7);

    // Assert
    expect(fetchMock).toHaveBeenCalledWith('/api/years', { headers: sessionHeaders });
  });

  it('Should ask for the month with the expected user in a header, not in the URL', async () => {
    // Arrange
    const fetchMock = answerWith([]);

    // Act
    await getTrackerListMock(11, 2026, 7);

    // Assert
    expect(fetchMock).toHaveBeenCalledWith('/api/dashboard?monthId=11&yearId=2026', { headers: sessionHeaders });
  });

  it('Should save the month with the expected user in a header, not in the URL', async () => {
    // Arrange
    const fetchMock = answerWith(true);

    // Act
    await saveDashboardMock(7, 11, 2026, []);

    // Assert
    expect(fetchMock).toHaveBeenCalledWith('/api/dashboard?monthId=11&yearId=2026', expect.objectContaining({
      method: 'PUT',
      headers: { ...sessionHeaders, 'Content-Type': 'application/json' },
    }));
  });

  it('Should ask for the holidays without saying who the user is: they are not data of anyone', async () => {
    // Arrange
    const fetchMock = answerWith([]);

    // Act
    await getHolidaysMock(2026);

    // Assert
    expect(fetchMock).toHaveBeenCalledWith('/api/holidays?yearId=2026');
  });
});
