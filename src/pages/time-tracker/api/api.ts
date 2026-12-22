import * as server from './api-model';
import { getTrackerListMock, saveDashboardMock, getYearsMock, getHolidaysMock } from './api-mock';
import { getTrackerListReal, saveDashboardReal, getYearsReal, getHolidaysReal } from './api-real';

export const getYears = async (userId: number): Promise<number[]> => {
  if (import.meta.env.VITE_IS_MOCK === 'true') {
    return getYearsMock(userId);
  } else {
    return getYearsReal(userId);
  }
}

export const getHolidays = async (yearId: number): Promise<string[]> => {
  if (import.meta.env.VITE_IS_MOCK === 'true') {
    return getHolidaysMock(yearId);
  } else {
    return getHolidaysReal(yearId);
  }
}

export const getTrackerList = async (monthId: number, yearId: number, userId: number): Promise<server.DashboardModel[]> => {
  if (import.meta.env.VITE_IS_MOCK === 'true') {
    return getTrackerListMock(monthId, yearId, userId);
  } else {
    return getTrackerListReal(monthId, yearId, userId);
  }
}

export const saveDashboard = async (userId: number, monthId: number, yearId: number, dashboard: server.DashboardModel[]): Promise<boolean> => {
  if (import.meta.env.VITE_IS_MOCK === 'true') {
    return saveDashboardMock(userId, monthId, yearId, dashboard);
  } else {
    return saveDashboardReal(userId, monthId, yearId, dashboard);
  }
}
