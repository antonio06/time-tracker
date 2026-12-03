import React from 'react';
import * as vm from '@/common/model';
import { RowTable } from './row-table.component';
import { TotalLine } from './total-line.component';

interface Props {
  trackList: vm.DashboardVm[];
  days: Date[];
  onInputValueNumberChange: (taskId: number, dateId: number, newValue: number) => void;
  onInputValueStringChange: (taskId: number, newValue: string) => void;
  onDeleteTask: (taskId: number) => void;
  isReadOnly: boolean;
}

export const BodyTable: React.FC<Props> = ({ trackList, days, onInputValueNumberChange, onInputValueStringChange, onDeleteTask, isReadOnly }) => {
  return (
    <tbody>
      {
        trackList.map((track, id) => {
          return <RowTable key={id} track={track} index={id} days={days} onInputValueNumberChange={onInputValueNumberChange} onInputValueStringChange={onInputValueStringChange} onDeleteTask={onDeleteTask} isReadOnly={isReadOnly} />
        })
      }
      <TotalLine days={days} trackList={trackList} />
    </tbody>
  );
}
