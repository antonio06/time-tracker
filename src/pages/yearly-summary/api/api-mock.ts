import * as model from './api-model';
import { readJsonResponse } from '@/common/helpers';

const baseUrl = '/api/summary';
const holidaysUrl = '/api/holidays';

export const getYearTaskListMock = async (yearId: number, userId: number): Promise<model.DashboardModel[]> => {
  const response = await fetch(`${baseUrl}?yearId=${yearId}&userId=${userId}`);

  return readJsonResponse<model.DashboardModel[]>(response);
};

// Spain's national holidays of the year, as "YYYY-MM-DD". Rejects if the server has no list for that year
export const getHolidaysMock = async (yearId: number): Promise<string[]> => {
  const response = await fetch(`${holidaysUrl}?yearId=${yearId}`);

  return readJsonResponse<string[]>(response);
};
