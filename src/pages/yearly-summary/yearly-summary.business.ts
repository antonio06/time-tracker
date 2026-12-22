import * as vm from '@/common/model';
import { getDaysInMonth, getTaskTotal, isNonWorkingDay } from '@/common/helpers';
import type { LoadStatus } from '@/common/components/load-status';
import type { YearlySummaryVm } from './yearly-summary.vm';

// Status line of the page, also announced by screen readers
export const getSummaryStatusMessage = (status: LoadStatus, year: number): string => {
  const messages: Record<LoadStatus, string> = {
    loading: `Loading ${year}…`,
    ready: `${year} loaded.`,
    error: `${year} could not be loaded.`,
  };
  return messages[status];
};

const MONTHS_OF_YEAR = Array.from({ length: 12 }, (_, index) => index + 1);

// Months are 1-based. getDaysInMonth(13, year) would return the days of January of the next year
const isMonthOfYear = (monthId: number): boolean => Number.isInteger(monthId) && monthId >= 1 && monthId <= 12;

// Monday to Friday of the whole year, without the national holidays. A holiday that falls on a weekend is
// already left out, so it is not taken off twice
export const getWorkingDaysInYear = (year: number, holidays: vm.HolidaysVm): number => (
  MONTHS_OF_YEAR
    .flatMap((month) => getDaysInMonth(month, year))
    .filter((day) => !isNonWorkingDay(day, holidays))
    .length
);

// Only counts the tasks of the year and, like the table, only the days of each task's month (weekends included)
export const getYearTotal = (trackerList: vm.DashboardVm[], year: number): number => (
  Array.isArray(trackerList) ? trackerList
    .filter((tracker) => tracker.yearId === year && isMonthOfYear(tracker.monthId))
    .reduce((total, tracker) => total + getTaskTotal(tracker, getDaysInMonth(tracker.monthId, year).length), 0) : 0
);

// The average is the year total divided by the working days of the whole year, holidays left out. The hours
// worked on a weekend or a holiday still count in the total
export const getYearlySummary = (trackerList: vm.DashboardVm[], year: number, holidays: vm.HolidaysVm): YearlySummaryVm => {
  const totalWorkHoursByYear = getYearTotal(trackerList, year);
  const workingDays = getWorkingDaysInYear(year, holidays);

  return {
    totalWorkHoursByYear,
    averageWorkHours: workingDays > 0 ? totalWorkHoursByYear / workingDays : 0,
  };
};
