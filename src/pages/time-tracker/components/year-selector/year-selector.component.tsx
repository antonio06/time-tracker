import React from "react";
import { useTimeContext } from "@/common/context";
import styles from "./year-selector.module.css";

interface Props {
	onYearChange: (newYear: number) => void;
}

export const YearSelector: React.FC<Props> = ({ onYearChange }) => {
	const { year } = useTimeContext();

	const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
		const yearId = event.target.value;
		if (yearId) {
			const yearNum = Number(yearId);
			onYearChange(yearNum);
		}
	};

	return (
		<>
			<select name="year" aria-label="Year" className={styles.yearSelector} value={String(year)} onChange={handleChange}>
				<option value="">Select year</option>
				<option value="2025">2025</option>
				<option value="2026">2026</option>
			</select>
		</>
	)
}