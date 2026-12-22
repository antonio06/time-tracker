import React from 'react';
import * as vm from '@/common/model';
import { getTaskHoursByDay, getTaskTotal, getLongDayLabel, isHoliday, isNonWorkingDay, formatHours, roundHours } from '@/common/helpers';
import trashIcon from '@/assets/trash.svg';
import classes from './row-table.module.css';

interface Props {
  track: vm.DashboardVm;
  index: number;
  days: Date[];
  holidays: vm.HolidaysVm;
  onInputValueNumberChange: (taskId: number, dateId: number, newValue: number) => void;
  onInputValueStringChange: (taskId: number, newValue: string) => void;
  onDeleteTask: (taskId: number) => void;
  isReadOnly: boolean;
}

// While read-only the controls use readOnly and aria-disabled, not disabled, so they keep the focus
export const RowTable: React.FC<Props> = ({ track, days, holidays, onInputValueNumberChange, onInputValueStringChange, onDeleteTask, isReadOnly }) => {
  const handleDeleteTask = (taskId: number) => {
    onDeleteTask(taskId);
  }

  // The hours are rounded to two decimals when the input loses focus or Enter is pressed, not on every key
  // press, or 1.005 couldn't be typed. It reads the state, not the input, and only changes it if the rounding
  // changes something, so leaving a cell that was not edited doesn't mark the month as unsaved
  const commitHours = (dateId: number) => {
    const hours = getTaskHoursByDay(track, dateId);
    const roundedHours = roundHours(hours);
    if (roundedHours !== hours) {
      onInputValueNumberChange(track.id, dateId, roundedHours);
    }
  }

  const taskName = track.task.trim() || 'untitled task';

  return (
    <tr>
      <td>
        <button className={classes.deleteButton} aria-disabled={isReadOnly || undefined} onClick={() => handleDeleteTask(track.id)}><img src={trashIcon} alt={`Delete ${taskName}`} /></button>
      </td>
      <td className={classes.cell}>

        <input
          name={`task-${track.id}-name`}
          aria-label="Task name"
          className={classes.taskName}
          value={track.task}
          onChange={(e) => onInputValueStringChange(track.id, e.target.value)}
          readOnly={isReadOnly}
        />
      </td>
      {
        // One cell per day of the month, the same days as the header. dateId is 0-based (0 = 1st of the month)
        days.map((date, dateId) => {
          const isHolidayDate = isHoliday(date, holidays);
          return (
            <td key={dateId} className={isHolidayDate ? `${classes.cell} ${classes.holiday}` : classes.cell}>
              <input
                name={`task-${track.id}-day-${dateId + 1}`}
                // A holiday also says so in its name: without it, a screen reader user would only know that the cell is
                // unavailable, and a holiday on a weekday has no other reason to be
                aria-label={`Hours for ${taskName} on ${getLongDayLabel(date)}${isHolidayDate ? ' (holiday)' : ''}`}
                value={getTaskHoursByDay(track, dateId)}
                onChange={(e) => onInputValueNumberChange(track.id, dateId, Number(e.target.value))}
                onBlur={() => commitHours(dateId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    commitHours(dateId);
                  }
                }}
                type="number"
                min={0}
                // A quarter of an hour per arrow press
                step={0.25}
                // For the browser, a value that is not a multiple of the step is invalid, but the app accepts any value with
                // two decimals. The empty title hides the browser's tooltip about it, and aria-invalid keeps screen readers
                // from announcing the cell as invalid
                title=""
                aria-invalid={false}
                readOnly={isReadOnly}
                // The hours already saved on a weekend or a holiday are still shown, and they still count in the totals
                disabled={isNonWorkingDay(date, holidays)}
              />
            </td>
          );
        })
      }
      <td className={classes.total}>
        {formatHours(getTaskTotal(track, days.length))}
      </td>
    </tr>
  )
}
