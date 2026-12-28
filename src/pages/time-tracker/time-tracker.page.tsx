import React from 'react';
import { Link, useBlocker, type BlockerFunction } from 'react-router-dom';
import { TimeTable } from '@/common/components'
import { ActionsComponent, MonthSelector, YearSelector } from './components';
import { Alert, useHideMessage } from '@/common/components/alert';
import { LoadStatusLine } from '@/common/components/load-status';
import * as vm from '@/common/model';
import * as api from './api';
import { getMonthName, createLatestRequestTracker } from '@/common/helpers';
import { mapToVm, createEmptyTrack, mapToModel, mapYearsToVm, mapHolidaysToVm } from './time-tracker.mapper';
import { exportTimesheetToExcel } from './time-tracker.excel';
import { updateTaskHoursByDay, isValidHours, getPeriodChangeWarning, getLeaveWarning, isLeaveBlocked, getSaveErrorMessage, getSelectableYears, getSheetStatusMessage, isSheetEditable, type SheetStatus } from './time-tracker.business';
import { getDaysInMonth } from '@/common/helpers';
import { useTimeContext, useUserContext, useUnsavedChangesContext } from '@/common/context';
import { switchRoutes } from '@/core/router';
import classes from './time-tracker.module.css';

export const TimeTrackerPage: React.FC = () => {
  const [trackerList, setTrackerList] = React.useState<vm.DashboardVm[]>([]);
  const { message, isSuccess, isVisible, alertId, hideAlert, closeAlert } = useHideMessage();
  const { month, year, setMonth, setYear } = useTimeContext();
  const { user, isLoggingOut } = useUserContext();
  const { isDirty, setIsDirty, hasUnsavedChanges, setIsSaving } = useUnsavedChangesContext();

  const [requests] = React.useState(createLatestRequestTracker);

  // Empty while they are loading or if that failed: the selector then only has the year on screen
  const [serverYears, setServerYears] = React.useState<number[]>([]);
  const [yearRequests] = React.useState(createLatestRequestTracker);

  // The national holidays of the year on screen. Empty while they are loading or if that failed: no cell is
  // then blocked for being a holiday. The keys have the year in them, so the ones of another year don't match
  const [holidays, setHolidays] = React.useState<vm.HolidaysVm>(() => new Set());
  const [holidayRequests] = React.useState(createLatestRequestTracker);

  const [status, setStatus] = React.useState<SheetStatus>('loading');
  const statusId = React.useId();
  const isEditable = isSheetEditable(status, isLoggingOut);

  // Another month, year or user: the tasks on screen are not its tasks. Adjusted while rendering, not
  // in an effect, so no frame shows them as editable under the new title. Nothing unsaved is lost,
  // as the month and the year can't be changed with unsaved changes
  const period = `${user.id}-${year}-${month}`;
  const [shownPeriod, setShownPeriod] = React.useState(period);
  if (shownPeriod !== period) {
    setShownPeriod(period);
    setStatus('loading');
    setTrackerList([]);
  }

  // Only the response of the latest request counts, whatever order they arrive in: an old
  // one would show the tasks of another month under the new title, or a wrong alert if it fails.
  // It also covers the reload after Save, which calls this same function.
  const loadedTrackerList = React.useCallback(() => {
    const isLatestRequest = requests.start();
    api.getTrackerList(month, year, user.id).then((result) => {
      if (!isLatestRequest()) {
        return;
      }
      if (result) {
        const mappedData = mapToVm(result);
        setTrackerList(mappedData);
        setStatus('ready');
      } else {
        setStatus('error');
        hideAlert('Failed to load tracker list', false, true);
      }
    }).catch((error) => {
      if (!isLatestRequest()) {
        return;
      }
      setStatus('error');
      hideAlert(`Error loading tracker list: ${error}`, false, true);
    });
  }, [month, year, user.id, hideAlert, requests]);

  const retryLoad = () => {
    // The alert on screen is about the load that failed. The exception is the error of the years or of the
    // holidays, which is closed too although they are still missing (accepted limit)
    closeAlert();
    setStatus('loading');
    loadedTrackerList();
  };

  // Called on every local change. The success message is about the save, and stops being true here
  const markAsDirty = () => {
    if (isSuccess) {
      closeAlert();
    }
    setIsDirty(true);
  };

  // The unavailable controls can still be focused and clicked, so every action checks isEditable
  const handledInputValueNumberChange = (taskId: number, dateId: number, newValue: number) => {
    // An invalid value (a negative one) is ignored, not changed to 0: the controlled input goes back to its
    // previous value, so a "-" typed in front of a 5 doesn't lose the 5, and nothing is marked as unsaved
    if (!isEditable || !isValidHours(newValue)) {
      return;
    }

    const updatedTrackerList = trackerList.map(track => {
      return taskId === track.id ? updateTaskHoursByDay(track, dateId, newValue) : { ...track }
    })

    setTrackerList([...updatedTrackerList]);
    markAsDirty();
  }

  const handleMonthChange = (newMonth: number) => {
    const warning = getPeriodChangeWarning(status, isDirty, 'month');
    if (warning) {
      hideAlert(warning, false, true);
      return;
    }
    // The alert on screen is about the month being left. The exception is the error of the years or of the
    // holidays, which is closed here too (accepted limit)
    closeAlert();
    setMonth(newMonth);
  };

  const handleYearChange = (newYear: number) => {
    const warning = getPeriodChangeWarning(status, isDirty, 'year');
    if (warning) {
      hideAlert(warning, false, true);
      return;
    }
    closeAlert();
    setYear(newYear);
  };

  // Every way to another route goes through here: the links of the page and of the header, the logout and
  // the browser's Back and Forward. Closing the tab is not one of them: UnsavedChangesProvider handles it
  const shouldBlockLeaving = React.useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) => (
      currentLocation.pathname !== nextLocation.pathname && isLeaveBlocked(status, hasUnsavedChanges())
    ),
    [status, hasUnsavedChanges],
  );
  const blocker = useBlocker(shouldBlockLeaving);

  React.useEffect(() => {
    if (blocker.state !== 'blocked') {
      return;
    }
    // A pending save can't be left behind: the page that comes back could load the old month
    const leaveWarning = getLeaveWarning(status);
    if (leaveWarning) {
      blocker.reset();
      hideAlert(leaveWarning, false, true);
      return;
    }
    // Leaving the page discards the local changes (the yearly summary only shows saved data). There
    // may be nothing left to lose, if the save ended after the block and before this effect
    if (!hasUnsavedChanges() || window.confirm('You have unsaved changes. Do you want to leave anyway?')) {
      // Delayed as in the prompt of React Router: after Back, proceeding at once can race with the
      // history being restored
      setTimeout(blocker.proceed, 0);
    } else {
      blocker.reset();
    }
  }, [blocker, status, hasUnsavedChanges, hideAlert]);

  const handledInputValueStringChange = (taskId: number, newValue: string) => {
    if (!isEditable) {
      return;
    }

    const updatedTrackerList = trackerList.map(track => {
      return taskId === track.id ? { ...track, task: newValue } : { ...track }
    })

    setTrackerList([...updatedTrackerList]);
    markAsDirty();
  }

  const addTask = () => {
    if (!isEditable) {
      return;
    }

    const newTask = createEmptyTrack(getDaysInMonth(month, year).length, month, year);
    setTrackerList(prev => [...prev, newTask]);
    markAsDirty();
  }

  const saveDashboard = () => {
    if (!isEditable) {
      return;
    }

    // Whatever is on screen is about before this save. The exception is the error of the years or of the
    // holidays, which is closed too although they are still missing (accepted limit)
    closeAlert();
    const dashboardModel = mapToModel(trackerList);
    setStatus('saving');
    api.saveDashboard(user.id, month, year, dashboardModel).then((isSaved) => {
      if (isSaved) {
        setIsDirty(false);
        hideAlert('Dashboard saved successfully', true, true);
        // Not editable until the saved month is loaded: the response would overwrite the changes
        setStatus('loading');
        loadedTrackerList();
      } else {
        setStatus('ready');
        hideAlert('Failed to save dashboard', false, true);
      }
    }).catch((error) => {
      // Also after a timeout, which doesn't say whether the server saved: the changes are still here
      // (isDirty is untouched) and saving again is safe
      setStatus('ready');
      hideAlert(getSaveErrorMessage(error), false, true);
    });
  }

  const deleteTask = (taskId: number): void => {
    if (!isEditable) {
      return;
    }

    setTrackerList(prev => prev.filter(track => track.id !== taskId));
    markAsDirty();
  }

  const generateExcelFile = async () => {
    if (!isEditable) {
      return;
    }

    try {
      await exportTimesheetToExcel(trackerList, month, year);
    } catch (error) {
      hideAlert(`Error generating Excel file: ${error}`, false, true);
    }
  };

  // The header and the tab-closing warning also need to know that a save is in flight
  const isSaving = status === 'saving';
  React.useEffect(() => {
    setIsSaving(isSaving);
  }, [isSaving, setIsSaving]);

  React.useEffect(() => {
    loadedTrackerList();
    // When the month, the year or the user changes, or the page unmounts, whatever is still pending is stale
    return () => requests.invalidate();
  }, [loadedTrackerList, requests]);

  // Apart from the month: without the years, the month can still be edited
  React.useEffect(() => {
    const isLatestRequest = yearRequests.start();
    api.getYears(user.id).then((result) => {
      if (isLatestRequest()) {
        setServerYears(mapYearsToVm(result));
      }
    }).catch((error) => {
      if (isLatestRequest()) {
        hideAlert(`Error loading years: ${error}`, false, true);
      }
    });
    return () => yearRequests.invalidate();
  }, [user.id, hideAlert, yearRequests]);

  // Apart from the month and the years, and only by year: without the holidays the month can still be edited,
  // as nothing is lost if a holiday cell is typed in. Only the response of the latest year counts
  React.useEffect(() => {
    const isLatestRequest = holidayRequests.start();
    api.getHolidays(year).then((result) => {
      if (isLatestRequest()) {
        setHolidays(mapHolidaysToVm(result));
      }
    }).catch((error) => {
      if (isLatestRequest()) {
        hideAlert(`Error loading holidays: ${error}`, false, true);
      }
    });
    return () => holidayRequests.invalidate();
  }, [year, hideAlert, holidayRequests]);

  return (
    <div className={classes.container}>
      <div className={classes.header}>
        <div>
          <h1 className={classes.title}>Monthly Timesheet</h1>
          <h2>{getMonthName(month)} {year}</h2>
          <Link to={switchRoutes.yearlySummary} className={classes.yearlySummaryLink}>Yearly summary</Link>
        </div>
        <div className={classes.selectors}>
          <MonthSelector onMonthChange={handleMonthChange} />
          <YearSelector years={getSelectableYears(serverYears, year)} onYearChange={handleYearChange} />
        </div>
        <ActionsComponent onAddTask={addTask} onGenerateExcelFile={generateExcelFile} onSaveDashboard={saveDashboard} isDisabled={!isEditable} statusId={statusId} />
      </div>
      {/* While logging out it gets 'loading': with 'ready' the message would be visually hidden */}
      <LoadStatusLine id={statusId} status={isLoggingOut ? 'loading' : status} message={getSheetStatusMessage(status, `${getMonthName(month)} ${year}`, isLoggingOut)} onRetry={retryLoad} />
      <TimeTable trackerList={trackerList} holidays={holidays} onInputValueNumberChange={handledInputValueNumberChange} onInputValueStringChange={handledInputValueStringChange} onDeleteTask={deleteTask} isReadOnly={!isEditable} isBusy={status === 'loading' || status === 'saving'} />

      <Alert message={message} isSuccess={isSuccess} isVisible={isVisible} alertId={alertId} onClose={closeAlert} />
    </div>
  );
};
