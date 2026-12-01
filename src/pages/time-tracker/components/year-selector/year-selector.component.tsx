import React from 'react';
import { getDefaultYear, useTimeContext } from '@/common/context';
import classes from './year-selector.module.css';
import { FIRST_YEAR } from './years';
import { getYearRange } from '@/common/helpers';

interface Props {
	onYearChange: (newYear: number) => void;
}

export const YearSelector: React.FC<Props> = ({ onYearChange }) => {
	const { year } = useTimeContext();

	return (
		<>
			<select name="year" aria-label="Year" className={classes.yearSelector} value={String(year)} onChange={(e) => onYearChange(Number(e.target.value))}>
				{
					getYearRange(FIRST_YEAR, getDefaultYear()).map(yearOption => (
						<option key={yearOption} value={yearOption}>{yearOption}</option>
					))
				}
			</select>
		</>
	)
}
