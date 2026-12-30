import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { AppLayout } from './app-layout';

describe('AppLayout', () => {
  it('Should put the alert slot before the content and outside main', () => {
    // Arrange
    // Without the header, which needs a router and the contexts
    const layout = React.createElement(AppLayout, { isLoggedIn: false, children: React.createElement('p', null, 'Content') });

    // Act
    const markup = renderToStaticMarkup(layout);

    // Assert
    expect(markup).toMatch(/<div><\/div><main[^>]*><p>Content<\/p><\/main>/);
  });

  it('Should put the header before the alert slot', () => {
    // Arrange
    const layout = React.createElement(AppLayout, { isLoggedIn: true, children: React.createElement('p', null, 'Content') });

    // Act
    const markup = renderToStaticMarkup(React.createElement(MemoryRouter, null, layout));

    // Assert
    expect(markup).toMatch(/aria-label="Log out"[\s\S]*<div><\/div><main/);
  });
});
