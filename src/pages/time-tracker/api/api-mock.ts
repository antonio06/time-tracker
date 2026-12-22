import * as server from './api-model';
import { readJsonResponse } from '@/common/helpers';

const baseUrl = `${import.meta.env.VITE_BASE_URL}/api/dashboard`;
const yearsUrl = `${import.meta.env.VITE_BASE_URL}/api/years`;
const holidaysUrl = `${import.meta.env.VITE_BASE_URL}/api/holidays`;

// A save that never answers would leave the page in "Saving…" until the browser gives up, and the page
// can't be left meanwhile. The wait ends with a TimeoutError, which says nothing about whether the
// server saved (see getSaveErrorMessage). The real API has to do the same
const SAVE_TIMEOUT_MS = 15_000;

export const getYearsMock = async (userId: number): Promise<number[]> => {
  const response = await fetch(`${yearsUrl}?userId=${userId}`);

  return readJsonResponse<number[]>(response);
}

// Spain's national holidays of the year, as "YYYY-MM-DD". Rejects if the server has no list for that year
export const getHolidaysMock = async (yearId: number): Promise<string[]> => {
  const response = await fetch(`${holidaysUrl}?yearId=${yearId}`);

  return readJsonResponse<string[]>(response);
}

export const getTrackerListMock = async (monthId: number, yearId: number, userId: number): Promise<server.DashboardModel[]> => {
  const response = await fetch(`${baseUrl}?monthId=${monthId}&yearId=${yearId}&userId=${userId}`);

  return readJsonResponse<server.DashboardModel[]>(response);
}

export const saveDashboardMock = async (userId: number, monthId: number, yearId: number, dashboard: server.DashboardModel[]): Promise<boolean> => {
  const response = await fetch(`${baseUrl}?userId=${userId}&monthId=${monthId}&yearId=${yearId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dashboard),
    signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
  });

  return readJsonResponse<boolean>(response);
}
