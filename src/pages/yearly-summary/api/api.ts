import * as model from './api-model';
import { getYearTaskListMock, getHolidaysMock } from './api-mock';
import { getYearTaskListReal, getHolidaysReal } from './api-real';

export const getYearTaskList = async (yearId: number, userId: number): Promise<model.DashboardModel[]> => {
  if (import.meta.env.VITE_IS_MOCK === 'true') {
    return getYearTaskListMock(yearId, userId);
  } else {
    return getYearTaskListReal(yearId, userId);
  }
};

export const getHolidays = async (yearId: number): Promise<string[]> => {
  if (import.meta.env.VITE_IS_MOCK === 'true') {
    return getHolidaysMock(yearId);
  } else {
    return getHolidaysReal(yearId);
  }
};
