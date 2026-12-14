import * as server from './api-model';
import { readJsonResponse } from '@/common/helpers';

const baseUrl = `${import.meta.env.VITE_BASE_URL}/api/dashboard`;
const yearsUrl = `${import.meta.env.VITE_BASE_URL}/api/years`;

export const getYearsMock = async (userId: number): Promise<number[]> => {
  const response = await fetch(`${yearsUrl}?userId=${userId}`);

  return readJsonResponse<number[]>(response);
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
  });

  return readJsonResponse<boolean>(response);
}
