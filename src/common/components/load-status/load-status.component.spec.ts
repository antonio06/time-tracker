import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { LoadStatus } from './load-status.business';
import { LoadStatusLine } from './load-status.component';

type Status = LoadStatus | 'saving';

// Rendered to a string, so no DOM or testing library is needed
const renderStatus = (status: Status) =>
  renderToStaticMarkup(React.createElement(LoadStatusLine, { id: 'load-status', status, message: 'Test message', onRetry: vi.fn() }));

const statuses: Status[] = ['loading', 'ready', 'saving', 'error'];

describe('LoadStatusLine', () => {
  it('Should keep the message in a live region with the given id in every status', () => {
    // Arrange
    const liveRegion = /<p id="load-status" role="status"[^>]*>Test message<\/p>/;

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

  it('Should not offer to retry without a retry action', () => {
    // Arrange
    const line = React.createElement(LoadStatusLine, { status: 'error', message: 'Test message' });

    // Act
    const markup = renderToStaticMarkup(line);

    // Assert
    expect(markup).not.toContain('<button');
  });
});
