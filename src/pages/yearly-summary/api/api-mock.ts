import * as model from './api-model';
import { readJsonResponse } from '@/common/helpers';

const baseUrl = `${import.meta.env.VITE_BASE_URL}/api/summary`;

export const getYearTaskListMock = async (yearId: number, userId: number): Promise<model.DashboardModel[]> => {
  const response = await fetch(`${baseUrl}?yearId=${yearId}&userId=${userId}`);

  return readJsonResponse<model.DashboardModel[]>(response);
};
