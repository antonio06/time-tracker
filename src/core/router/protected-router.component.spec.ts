import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { UserContext } from '@/common/context';
import { ProtectedRoute } from './protected-router.component';

// Rendered to a string: effects don't run, so the session is never asked for
const renderRoute = (user: { id: number; name: string }, isSessionKnown: boolean) =>
  renderToStaticMarkup(
    React.createElement(UserContext.Provider, { value: { user, setUser: () => { }, isSessionKnown, isLoggingOut: false, setIsLoggingOut: () => { } } },
      React.createElement(MemoryRouter, null,
        React.createElement(ProtectedRoute, { children: React.createElement('p', null, 'Private page') }))),
  );

const noUser = { id: 0, name: '' };

describe('ProtectedRoute', () => {
  it('Should show the page to a user', () => {
    // Arrange
    const user = { id: 1, name: 'user1' };

    // Act
    const markup = renderRoute(user, true);

    // Assert
    expect(markup).toEqual('<p>Private page</p>');
  });

  it('Should check the session, without showing the page, when it is not known yet', () => {
    // Arrange
    const isSessionKnown = false;

    // Act
    const markup = renderRoute(noUser, isSessionKnown);

    // Assert
    expect(markup).toContain('Checking session…');
    expect(markup).not.toContain('Private page');
  });

  it('Should neither show the page nor check the session when it is known that there is no user', () => {
    // Arrange
    const isSessionKnown = true;

    // Act
    const markup = renderRoute(noUser, isSessionKnown);

    // Assert
    expect(markup).not.toContain('Private page');
    expect(markup).not.toContain('Checking session…');
  });
});
