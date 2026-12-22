import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as vm from '@/common/model';
import { getDaysInMonth } from '@/common/helpers';
import { RowTable } from './row-table.component';

// January 2026: the 1st is a Thursday (a holiday), the 2nd a Friday, the 3rd a Saturday and the 4th a Sunday.
// The task has 4.5 hours on the 1st
const track: vm.DashboardVm = {
  id: 1,
  task: 'Task 1',
  monthId: 1,
  yearId: 2026,
  workedHours: [{ value: 4.5, taskId: 1, dateId: 0 }],
};

// Rendered to a string, so no DOM or testing library is needed. A row has to be inside a table
const renderRow = (holidays: vm.HolidaysVm): string => renderToStaticMarkup(
  React.createElement('table', null,
    React.createElement('tbody', null,
      React.createElement(RowTable, {
        track,
        index: 0,
        days: getDaysInMonth(1, 2026),
        holidays,
        onInputValueNumberChange: () => { },
        onInputValueStringChange: () => { },
        onDeleteTask: () => { },
        isReadOnly: false,
      }))),
);

const getInputs = (markup: string): string[] => markup.match(/<input[^>]*>/g) ?? [];
const getHoursInput = (markup: string, dayLabel: string): string => (
  getInputs(markup).find((input) => input.includes(`aria-label="Hours for Task 1 on ${dayLabel}"`)) ?? ''
);
const isDisabled = (input: string): boolean => / disabled=""/.test(input);

describe('RowTable', () => {
  it('Should disable a holiday from Monday to Friday and say so in its name, keeping the hours it has', () => {
    // Arrange
    const holidays = new Set(['2026-01-01']);

    // Act
    const markup = renderRow(holidays);

    // Assert
    const input = getHoursInput(markup, 'Thursday, January 1 (holiday)');
    expect(input).not.toBe('');
    expect(isDisabled(input)).toBe(true);
    expect(input).toContain('value="4.5"');
  });

  it('Should leave a day from Monday to Friday that is not a holiday enabled, with its usual name', () => {
    // Arrange
    const holidays = new Set(['2026-01-01']);

    // Act
    const markup = renderRow(holidays);

    // Assert
    const input = getHoursInput(markup, 'Friday, January 2');
    expect(input).not.toBe('');
    expect(isDisabled(input)).toBe(false);
  });

  it('Should disable a weekend that is not a holiday without calling it a holiday', () => {
    // Arrange
    const holidays = new Set(['2026-01-01']);

    // Act
    const markup = renderRow(holidays);

    // Assert
    const input = getHoursInput(markup, 'Sunday, January 4');
    expect(input).not.toBe('');
    expect(isDisabled(input)).toBe(true);
  });

  it('Should call a holiday that falls on a weekend a holiday', () => {
    // Arrange
    const holidays = new Set(['2026-01-03']);

    // Act
    const markup = renderRow(holidays);

    // Assert
    const input = getHoursInput(markup, 'Saturday, January 3 (holiday)');
    expect(input).not.toBe('');
    expect(isDisabled(input)).toBe(true);
  });

  it('Should only disable the weekends when there are no holidays', () => {
    // Arrange
    const holidays = new Set<string>();

    // Act
    const markup = renderRow(holidays);

    // Assert
    // January 2026 has 9 Saturdays and Sundays. The name of the task is not disabled
    expect(getInputs(markup).filter(isDisabled)).toHaveLength(9);
    expect(markup).not.toContain('(holiday)');
  });

  it('Should disable one more cell for every holiday from Monday to Friday', () => {
    // Arrange
    const holidays = new Set(['2026-01-01', '2026-01-06']); // A Thursday and a Tuesday

    // Act
    const markup = renderRow(holidays);

    // Assert
    expect(getInputs(markup).filter(isDisabled)).toHaveLength(11);
  });

  it('Should give the cell of a holiday a different class from the others', () => {
    // Arrange
    const holidays = new Set(['2026-01-01']);

    // Act
    const markup = renderRow(holidays);

    // Assert
    const cellClasses = [...markup.matchAll(/<td class="([^"]*)"><input[^>]*aria-label="Hours for Task 1 on ([^"]*)"/g)]
      .map(([, cellClass, dayLabel]) => ({ cellClass, dayLabel }));
    const holidayCell = cellClasses.find(({ dayLabel }) => dayLabel === 'Thursday, January 1 (holiday)');
    const otherCell = cellClasses.find(({ dayLabel }) => dayLabel === 'Friday, January 2');
    expect(holidayCell).toBeDefined();
    expect(otherCell).toBeDefined();
    expect(holidayCell?.cellClass).not.toBe(otherCell?.cellClass);
  });
});
