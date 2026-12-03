import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SheetStatus } from '@/pages/time-tracker/time-tracker.business';
import { MonthStatus } from './month-status.component';

// Rendered to a string, so no DOM or testing library is needed
const renderStatus = (status: SheetStatus) =>
  renderToStaticMarkup(React.createElement(MonthStatus, { id: 'month-status', status, message: 'Test message', onRetry: vi.fn() }));

const statuses: SheetStatus[] = ['loading', 'ready', 'saving', 'error'];

describe('MonthStatus', () => {
  it('Should keep the message in a live region with the given id in every status', () => {
    // Arrange
    const liveRegion = /<p id="month-status" role="status"[^>]*>Test message<\/p>/;

    // Act
    const markups = statuses.map(renderStatus);

    // Assert
    markups.forEach((markup) => expect(markup).toMatch(liveRegion));
  });

  it('Should offer to retry only when the load failed', () => {
    // Arrange
    const retryButton = '>Retry</button>';

    // Act
    const statusesWithRetry = statuses.filter((status) => renderStatus(status).includes(retryButton));

    // Assert
    expect(statusesWithRetry).toEqual(['error']);
  });
});
