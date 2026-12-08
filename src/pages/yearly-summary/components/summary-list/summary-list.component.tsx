import React from 'react';
import { formatHours } from '@/common/helpers';
import * as vm from '@/pages/yearly-summary/yearly-summary.vm';
import classes from './summary-list.module.css';

interface Props {
  // null while there are no figures: it is loading, or the load failed
  summary: vm.YearlySummaryVm | null;
  isLoading: boolean;
}

export const SummaryList: React.FC<Props> = ({ summary, isLoading }) => {
  // Only visual: the status line of the page already tells screen readers what is going on
  const placeholder = <span aria-hidden="true">—</span>;

  return (
    <dl className={classes.summaryList} aria-busy={isLoading}>
      <div className={classes.item}>
        <dt className={classes.label}>Total worked hours</dt>
        <dd className={classes.value}>{summary ? formatHours(summary.totalWorkHoursByYear) : placeholder}</dd>
      </div>
      <div className={classes.item}>
        <dt className={classes.label}>Average hours per working day</dt>
        <dd className={classes.value}>{summary ? formatHours(summary.averageWorkHours) : placeholder}</dd>
      </div>
    </dl>
  );
};
