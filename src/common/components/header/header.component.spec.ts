import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { UnsavedChangesContext, UserContext } from '@/common/context';
import { Header } from './header.component';

// Rendered to a string, so no DOM or testing library is needed. The router is for useNavigate and the link
const renderHeader = (path = '/') =>
  renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(Header)));

const renderHeaderSaving = () => {
  const unsavedChanges = { isDirty: true, setIsDirty: () => { }, hasUnsavedChanges: () => true, isSaving: true, setIsSaving: () => { } };
  return renderToStaticMarkup(
    React.createElement(UnsavedChangesContext.Provider, { value: unsavedChanges },
      React.createElement(MemoryRouter, null, React.createElement(Header))),
  );
};

const renderHeaderLoggingOut = () => {
  const userContext = { user: { id: 1, name: 'user1' }, setUser: () => { }, isSessionKnown: true, isLoggingOut: true, setIsLoggingOut: () => { } };
  return renderToStaticMarkup(
    React.createElement(UserContext.Provider, { value: userContext },
      React.createElement(MemoryRouter, null, React.createElement(Header))),
  );
};

describe('Header', () => {
  it('Should mark the logout as unavailable, and say why in its name, while logging out', () => {
    // Arrange
    const unavailableButton = /<button type="button"[^>]*aria-label="Log out \(logging out\)"[^>]*aria-disabled="true"/;

    // Act
    const markup = renderHeaderLoggingOut();

    // Assert
    expect(markup).toMatch(unavailableButton);
  });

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

  it('Should not mark the logout as unavailable when nothing is being saved', () => {
    // Arrange
    const unavailable = /aria-disabled/;

    // Act
    const markup = renderHeader();

    // Assert
    expect(markup).not.toMatch(unavailable);
  });

  it('Should link to the page that changes the password', () => {
    // Arrange
    const changePasswordLink = /<a[^>]*href="\/change-password"[^>]*>Change password<\/a>/;

    // Act
    const markup = renderHeader();

    // Assert
    expect(markup).toMatch(changePasswordLink);
  });

  it('Should mark the link to change the password as the current page only when on it', () => {
    // Arrange
    const currentLink = /<a[^>]*aria-current="page"[^>]*>Change password<\/a>/;

    // Act
    const markupOnThePage = renderHeader('/change-password');
    const markupElsewhere = renderHeader('/time-tracker');

    // Assert
    expect(markupOnThePage).toMatch(currentLink);
    expect(markupElsewhere).not.toContain('aria-current');
  });

  it('Should mark the logout as unavailable, and say why in its name, while saving', () => {
    // Arrange
    const unavailableButton = /<button type="button"[^>]*aria-label="Log out \(not available while saving\)"[^>]*aria-disabled="true"/;

    // Act
    const markup = renderHeaderSaving();

    // Assert
    expect(markup).toMatch(unavailableButton);
  });
});
