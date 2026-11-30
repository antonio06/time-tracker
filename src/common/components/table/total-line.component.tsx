import React from 'react';
import { getDayTotal, getMonthTotal, formatHours } from '@/common/helpers';
import * as vm from '@/common/model';
import classes from './total-line.module.css';

interface Props {
  days: Date[];
  trackList: vm.DashboardVm[];
}

export const TotalLine: React.FC<Props> = ({ days, trackList }) => {
  return (
    <tr>
      <td className={classes.cell}>Total</td>
      <td className={classes.cell}></td>
      {
        days.map((_, index) => (
          <td key={index} className={classes.cell}>
            <span className={classes.dayTotal}>{formatHours(getDayTotal(trackList, index))}</span>
          </td>
        ))
      }
      <td className={classes.total}>
        {formatHours(getMonthTotal(trackList, days.length))}
      </td>
    </tr>
  )
}
