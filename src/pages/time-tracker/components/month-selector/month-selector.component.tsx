import React from "react";
import { months } from "./months";
import { useTimeContext } from "@/common/context";
import classes from "./month-selector.module.css";

interface Props {
	onMonthChange: (newMonth: number) => void;
}

export const MonthSelector: React.FC<Props> = ({ onMonthChange }) => {
	const { month } = useTimeContext();

	return (
		<>
			<select name="month" aria-label="Month" className={classes.monthSelector} value={String(month)} onChange={(e) => onMonthChange(Number(e.target.value))}>
				{
					months.map(m => (
						<option key={m.value} value={String(m.value)}>
							{m.label}
						</option>
					))
				}
			</select>
		</>
	)
}