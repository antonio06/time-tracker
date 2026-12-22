import React from 'react';
import { Link } from 'react-router-dom';
import { Alert, useHideMessage } from '@/common/components/alert';
import { LoadStatusLine, type LoadStatus } from '@/common/components/load-status';
import { useTimeContext, useUserContext } from '@/common/context';
import { switchRoutes } from '@/core/router';
import { SummaryList } from './components';
import * as vm from './yearly-summary.vm';
import * as api from './api';
import { mapTaskListToVm, mapHolidaysToVm } from './yearly-summary.mapper';
import { getSummaryStatusMessage, getYearlySummary } from './yearly-summary.business';
import classes from './yearly-summary.module.css';

export const YearlySummaryPage: React.FC = () => {
  // null until the year is loaded: there are no figures to show, not even zeros
  const [summary, setSummary] = React.useState<vm.YearlySummaryVm | null>(null);
  const [status, setStatus] = React.useState<LoadStatus>('loading');
  const { message, isSuccess, isVisible, alertId, hideAlert, closeAlert } = useHideMessage();
  const { year } = useTimeContext();
  const { user } = useUserContext();

  const loadSummary = React.useCallback(() => {
    // Together with the tasks: the average divides by the working days, so without the holidays the figure
    // would be wrong. If either request fails, there is no summary
    Promise.all([api.getYearTaskList(year, user.id), api.getHolidays(year)]).then(([taskList, holidays]) => {
      const trackerList = mapTaskListToVm(taskList);
      setSummary(getYearlySummary(trackerList, year, mapHolidaysToVm(holidays)));
      setStatus('ready');
    }).catch((error) => {
      setStatus('error');
      hideAlert(`Error loading yearly summary: ${error}`, false, true);
    });
  }, [year, user.id, hideAlert]);

  React.useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const retryLoad = () => {
    // The alert on screen is about the load that failed
    closeAlert();
    setStatus('loading');
    loadSummary();
  };

  return (
    <div className={classes.container}>
      <h1 className={classes.title}>Yearly Summary</h1>
      <h2>{year}</h2>
      <LoadStatusLine status={status} message={getSummaryStatusMessage(status, year)} onRetry={retryLoad} align="start" />
      <SummaryList summary={summary} isLoading={status === 'loading'} />
      <Link to={switchRoutes.timeTracker} className={classes.backLink}>Back to Monthly Timesheet</Link>

      <Alert message={message} isSuccess={isSuccess} isVisible={isVisible} alertId={alertId} onClose={closeAlert} />
    </div>
  );
};
