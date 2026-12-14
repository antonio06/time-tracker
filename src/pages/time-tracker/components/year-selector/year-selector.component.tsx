import React from 'react';
import { useTimeContext } from '@/common/context';
import classes from './year-selector.module.css';

interface Props {
	// Must include the selected year, or the select would show another one
	years: number[];
	onYearChange: (newYear: number) => void;
}

export const YearSelector: React.FC<Props> = ({ years, onYearChange }) => {
	const { year } = useTimeContext();

	return (
		<>
			<select name="year" aria-label="Year" className={classes.yearSelector} value={String(year)} onChange={(e) => onYearChange(Number(e.target.value))}>
				{
					years.map(yearOption => (
						<option key={yearOption} value={yearOption}>{yearOption}</option>
					))
				}
			</select>
		</>
	)
}
