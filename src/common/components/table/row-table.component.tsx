import React from 'react';
import * as vm from '@/common/model';
import { getTaskHoursByDay, getTaskTotal, getLongDayLabel, isWeekend, formatHours } from '@/common/helpers';
import trashIcon from '@/assets/trash.svg';
import classes from './row-table.module.css';

interface Props {
  track: vm.DashboardVm;
  index: number;
  days: Date[];
  onInputValueNumberChange: (taskId: number, dateId: number, newValue: number) => void;
  onInputValueStringChange: (taskId: number, newValue: string) => void;
  onDeleteTask: (taskId: number) => void;
  isReadOnly: boolean;
}

// While read-only the controls use readOnly and aria-disabled, not disabled, so they keep the focus
export const RowTable: React.FC<Props> = ({ track, days, onInputValueNumberChange, onInputValueStringChange, onDeleteTask, isReadOnly }) => {
  const handleDeleteTask = (taskId: number) => {
    onDeleteTask(taskId);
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
        days.map((date, dateId) => (
          <td key={dateId} className={classes.cell}>
            <input
              name={`task-${track.id}-day-${dateId + 1}`}
              aria-label={`Hours for ${taskName} on ${getLongDayLabel(date)}`}
              value={getTaskHoursByDay(track, dateId)}
              onChange={(e) => onInputValueNumberChange(track.id, dateId, Number(e.target.value))}
              type="number"
              readOnly={isReadOnly}
              disabled={isWeekend(date)}
            />
          </td>
        ))
      }
      <td className={classes.total}>
        {formatHours(getTaskTotal(track, days.length))}
      </td>
    </tr>
  )
}
