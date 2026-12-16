import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useUnsavedChangesContext } from './unsaved-changes-context';
import { UnsavedChangesProvider } from './unsaved-changes-provider';

type UnsavedChanges = ReturnType<typeof useUnsavedChangesContext>;

// Rendered to a string, so no DOM is needed. Nothing renders again after that, so what
// hasUnsavedChanges returns can only come from the value that is updated at once
const renderProvider = (): UnsavedChanges => {
  const rendered: UnsavedChanges[] = [];
  const Probe: React.FC = () => {
    rendered.push(useUnsavedChangesContext());
    return null;
  };
  renderToStaticMarkup(React.createElement(UnsavedChangesProvider, { children: React.createElement(Probe) }));
  return rendered[0];
};

describe('UnsavedChangesProvider', () => {
  it('Should start without unsaved changes', () => {
    // Arrange
    const context = renderProvider();

    // Act
    const result = context.hasUnsavedChanges();

    // Assert
    expect(result).toBe(false);
  });

  it('Should report the unsaved changes before the next render', () => {
    // Arrange
    const context = renderProvider();

    // Act
    context.setIsDirty(true);

    // Assert
    expect(context.hasUnsavedChanges()).toBe(true);
  });

  it('Should report the discarded changes before the next render, as logout needs', () => {
    // Arrange
    const context = renderProvider();
    context.setIsDirty(true);

    // Act
    context.setIsDirty(false);

    // Assert
    expect(context.hasUnsavedChanges()).toBe(false);
  });
});
