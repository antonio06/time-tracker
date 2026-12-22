import * as model from './api/api-model';
import * as vm from '@/common/model';

export const mapToVm = (data: model.DashboardModel[]): vm.DashboardVm[] => {
  return Array.isArray(data) ? data.map(item => ({
    id: item.id,
    task: item.task,
    monthId: item.monthId,
    yearId: item.yearId,
    workedHours: mapWorkdHoursToVm(item.workedHours)
  })) : [];
}

export const mapYearsToVm = (years: number[]): number[] => (
  Array.isArray(years) ? [...years] : []
);

// The dates of the server are already the keys of the view model ("YYYY-MM-DD", see getDateKey)
export const mapHolidaysToVm = (holidays: string[]): vm.HolidaysVm => (
  new Set(Array.isArray(holidays) ? holidays : [])
);

const mapWorkdHoursToVm = (workedHours: model.WorkedHoursModel[]): vm.WorkedHoursVm[] => {
  return workedHours.map(wh => ({
    value: wh.value,
    taskId: wh.taskId,
    dateId: wh.dateId
  }));
}

export const createEmptyTrack = (numberOfDays: number, month: number, year: number): vm.DashboardVm => {
  const uniqueId = Date.now() + Math.random();
  return {
    id: uniqueId,
    task: '',
    monthId: month,
    yearId: year,
    workedHours: Array.from({ length: numberOfDays }, (_, i) => ({
      value: 0.00, taskId: uniqueId, dateId: i
    }))
  };
};

export const mapToModel = (data: vm.DashboardVm[]): model.DashboardModel[] => {
  return Array.isArray(data) ? data.map(item => ({
    id: item.id,
    task: item.task,
    monthId: item.monthId,
    yearId: item.yearId,
    workedHours: mapWorkedHoursToModel(item.workedHours)
  })) : [];
}

const mapWorkedHoursToModel = (workedHours: vm.WorkedHoursVm[]): model.WorkedHoursModel[] => {
  return workedHours.map(wh => ({
    value: wh.value,
    taskId: wh.taskId,
    dateId: wh.dateId
  }));
}
