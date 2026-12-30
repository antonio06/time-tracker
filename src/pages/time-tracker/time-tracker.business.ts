import * as vm from '@/common/model';
import { getDaysInMonth, getShortDayLabel, isTimeoutError } from '@/common/helpers';
import type { LoadStatus } from '@/common/components/load-status';

// State of the month on screen. Only 'ready' means that the tasks are the ones of the server for the
// month of the title, so it is the only status that allows editing, saving and exporting them
export type SheetStatus = LoadStatus | 'saving';

// Whether the tasks can be changed, saved or exported. Not while logging out either: the page is about to
// be gone, and a save would be left without an owner
export const isSheetEditable = (status: SheetStatus, isLoggingOut: boolean): boolean => (
  status === 'ready' && !isLoggingOut
);

// Status line of the page, also announced by screen readers. periodName is e.g. "December 2026"
export const getSheetStatusMessage = (status: SheetStatus, periodName: string, isLoggingOut = false): string => {
  if (isLoggingOut) {
    return 'Logging out…';
  }
  const messages: Record<SheetStatus, string> = {
    loading: `Loading ${periodName}…`,
    ready: `${periodName} loaded.`,
    saving: `Saving ${periodName}…`,
    error: `${periodName} could not be loaded. Editing is disabled.`,
  };
  return messages[status];
};

// Why the month or the year can't be changed right now, or null if it can. Loading and error don't
// block it, so a month that never loads doesn't trap the user
export const getPeriodChangeWarning = (status: SheetStatus, isDirty: boolean, field: 'month' | 'year'): string | null => {
  // The reload that follows a save is for the month being saved: it must still be on screen
  if (status === 'saving') {
    return `Saving in progress. Please wait before changing the ${field}.`;
  }
  return isDirty ? `You have unsaved changes. Please save before changing the ${field}.` : null;
};

// Why the page can't be left right now, or null if it can. While saving, the request has no owner once
// the page is gone: coming back would load the old month as ready, and saving it would undo the first save
export const getLeaveWarning = (status: SheetStatus): string | null => (
  status === 'saving' ? 'Saving in progress. Please wait before leaving the page.' : null
);

// Whether going to another page has to be stopped: to refuse it while saving, or to ask first
// when there are unsaved changes
export const isLeaveBlocked = (status: SheetStatus, hasUnsavedChanges: boolean): boolean => (
  getLeaveWarning(status) !== null || hasUnsavedChanges
);

// Alert of a save that was rejected or never arrived. After a timeout the server may have saved, so
// it is not a plain failure: the changes are still on screen, and saving again is safe because the
// PUT replaces the whole month
export const getSaveErrorMessage = (error: unknown): string => (
  isTimeoutError(error)
    ? 'The server did not answer in time. Your changes may or may not have been saved: press Save again to make sure.'
    : `Error saving dashboard: ${error}`
);

// Options of the year selector: the years of the server plus the one on screen, in ascending order and
// without repeats. While they are loading, or if that failed, there is only the one on screen, so the
// select always has the option of its value
export const getSelectableYears = (serverYears: number[], selectedYear: number): number[] => (
  [...new Set([...serverYears, selectedYear])].sort((a, b) => a - b)
);

// Labels of the Excel header, e.g. ["1 Sun", "2 Mon", ...]. Empty when the month is not 1-12
export const getDaysOfMonth = (month: number, year: number): string[] => (
  month >= 1 && month <= 12 ? getDaysInMonth(month, year).map(getShortDayLabel) : []
);

// Hours worked can't be negative. The page ignores a value that is not valid, so the input goes back to
// the one it had. NaN and Infinity can't come out of a number input, but they would break every total
export const isValidHours = (value: number): boolean => Number.isFinite(value) && value >= 0;

// Sets the hours of one task on one day. Leaves a single entry for that day whatever the task had
// (none, one or several), so getTaskHoursByDay returns exactly the typed value. Entries of other days,
// including those outside the month, are kept as they are. The result is sorted by day.
export const updateTaskHoursByDay = (tracker: vm.DashboardVm, dateId: number, value: number): vm.DashboardVm => ({
  ...tracker,
  workedHours: [
    ...tracker.workedHours.filter((workedHour) => workedHour.dateId !== dateId),
    { value, taskId: tracker.id, dateId },
  ].sort((a, b) => a.dateId - b.dateId),
});
