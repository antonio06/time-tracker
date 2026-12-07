import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { Header } from './header.component';

// Rendered to a string, so no DOM or testing library is needed. The router is for useNavigate
const renderHeader = () =>
  renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Header)));

describe('Header', () => {
  it('Should offer the logout as a button with an accessible name', () => {
    // Arrange
    const logoutButton = /<button type="button"[^>]*aria-label="Log out"/;

    // Act
    const markup = renderHeader();

    // Assert
    expect(markup).toMatch(logoutButton);
  });

  it('Should hide the logout icon from screen readers', () => {
    // Arrange
    const decorativeIcon = /aria-label="Log out"><img[^>]*alt=""[^>]*\/><\/button>/;

    // Act
    const markup = renderHeader();

    // Assert
    expect(markup).toMatch(decorativeIcon);
  });
});
