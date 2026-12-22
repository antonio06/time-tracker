import React from 'react';
import { HeadTable } from './head-table.component';
import { BodyTable } from './body-table.component';
import { getDaysInMonth } from '@/common/helpers';
import * as vm from '@/common/model';
import { useTimeContext } from '@/common/context';
import classes from './table.module.css';

interface Props {
  trackerList: vm.DashboardVm[];
  // The national holidays of the year on screen. The hours of those days can't be edited, like the weekends
  holidays: vm.HolidaysVm;
  onInputValueNumberChange: (taskId: number, dateId: number, newValue: number) => void;
  onInputValueStringChange: (taskId: number, newValue: string) => void;
  onDeleteTask: (taskId: number) => void;
  // The tasks can be read but not changed
  isReadOnly: boolean;
  // The tasks are being loaded or saved
  isBusy: boolean;
}

export const TimeTable: React.FC<Props> = ({ trackerList, holidays, onInputValueNumberChange: onInputChange, onInputValueStringChange, onDeleteTask, isReadOnly, isBusy }) => {
  const { month, year } = useTimeContext();
  const days = getDaysInMonth(month, year);

  return (
    <div className={classes.tableWrapper}>
      <table className={classes.table} aria-busy={isBusy}>
        <HeadTable days={days} />
        <BodyTable trackList={trackerList} days={days} holidays={holidays} onInputValueNumberChange={onInputChange} onInputValueStringChange={onInputValueStringChange} onDeleteTask={onDeleteTask} isReadOnly={isReadOnly} />
      </table>
    </div>
  )
};
