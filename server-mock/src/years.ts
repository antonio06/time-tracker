import type * as model from './api-model';

// Every year the user can select, in ascending order: from the first one with tasks to the current one,
// without gaps, so a year in between can be filled in. It starts in the previous year at the latest,
// so a new account can fill that one in too
export const getUserYears = (dashboard: model.Dashboard[], currentYear: number): number[] => {
  const firstYear = Math.min(currentYear - 1, ...dashboard.map((task) => task.yearId));
  return Array.from({ length: currentYear - firstYear + 1 }, (_, index) => firstYear + index);
};
