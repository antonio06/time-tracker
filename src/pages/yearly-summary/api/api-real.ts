import * as model from './api-model';

export const getYearTaskListReal = async (_yearId: number, _userId: number): Promise<model.DashboardModel[]> => {
  throw new Error('Not implemented ' + JSON.stringify([]));
};

export const getHolidaysReal = async (_yearId: number): Promise<string[]> => {
  throw new Error('Not implemented');
};
