import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Alert } from './alert.component';

// Rendered to a string, so no DOM or testing library is needed
const renderAlert = (isSuccess: boolean, isVisible: boolean) =>
  renderToStaticMarkup(React.createElement(Alert, { message: 'Test message', isSuccess, isVisible, alertId: 1, onClose: () => {} }));

describe('Alert', () => {
  it('Should keep both live regions mounted and empty while there is no visible message', () => {
    // Arrange
    const isVisible = false;

    // Act
    const markup = renderAlert(false, isVisible);

    // Assert
    expect(markup).toContain('<div role="status"></div><div role="alert"></div>');
  });

  it('Should put an error or a warning in the alert region and leave the status region empty', () => {
    // Arrange
    const isSuccess = false;

    // Act
    const markup = renderAlert(isSuccess, true);

    // Assert
    expect(markup).toMatch(/<div role="status"><\/div><div role="alert"><p[^>]*>Test message<\/p><\/div>/);
  });

  it('Should put a success message in the status region and leave the alert region empty', () => {
    // Arrange
    const isSuccess = true;

    // Act
    const markup = renderAlert(isSuccess, true);

    // Assert
    expect(markup).toMatch(/<div role="status"><p[^>]*>Test message<\/p><\/div><div role="alert"><\/div>/);
  });

  it('Should not offer a close button while there is no visible message', () => {
    // Arrange
    const isVisible = false;

    // Act
    const markup = renderAlert(true, isVisible);

    // Assert
    expect(markup).not.toContain('<button');
  });

  it('Should offer a close button with an accessible name, after and outside the live regions', () => {
    // Arrange
    const isSuccess = true;

    // Act
    const markup = renderAlert(isSuccess, true);

    // Assert
    expect(markup).toMatch(/<div role="alert"><\/div><button type="button"[^>]*aria-label="Close message"[^>]*>×<\/button>/);
  });
});
