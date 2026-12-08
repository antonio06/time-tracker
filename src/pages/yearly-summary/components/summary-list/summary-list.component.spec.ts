import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { formatHours } from '@/common/helpers';
import type { YearlySummaryVm } from '@/pages/yearly-summary/yearly-summary.vm';
import { SummaryList } from './summary-list.component';

// Rendered to a string, so no DOM or testing library is needed
const renderList = (summary: YearlySummaryVm | null, isLoading = false) =>
  renderToStaticMarkup(React.createElement(SummaryList, { summary, isLoading }));

// Content of each <dd>, in order: the total and the average
const getValues = (markup: string) => Array.from(markup.matchAll(/<dd[^>]*>(.*?)<\/dd>/g), (match) => match[1]);

describe('SummaryList', () => {
  it('Should show a dash hidden from screen readers instead of each figure when there is no summary', () => {
    // Arrange
    const placeholder = '<span aria-hidden="true">—</span>';

    // Act
    const result = getValues(renderList(null));

    // Assert
    expect(result).toEqual([placeholder, placeholder]);
  });

  it('Should show the figures of the summary', () => {
    // Arrange
    const summary = { totalWorkHoursByYear: 522, averageWorkHours: 2 };

    // Act
    const result = getValues(renderList(summary));

    // Assert
    expect(result).toEqual([formatHours(522), formatHours(2)]);
  });

  it('Should show zeros, not dashes, for a year with no hours', () => {
    // Arrange
    const summary = { totalWorkHoursByYear: 0, averageWorkHours: 0 };

    // Act
    const result = getValues(renderList(summary));

    // Assert
    expect(result).toEqual([formatHours(0), formatHours(0)]);
  });

  it('Should be marked as busy only while loading', () => {
    // Arrange
    const busy = 'aria-busy="true"';

    // Act
    const loadingMarkup = renderList(null, true);
    const failedMarkup = renderList(null, false);

    // Assert
    expect(loadingMarkup).toContain(busy);
    expect(failedMarkup).not.toContain(busy);
  });
});
