import { getSessionStatusMessage } from './session.business';

describe('session business specs', () => {
  it('Should say that the session is being checked, or that it could not be', () => {
    // Arrange
    const statuses = ['loading', 'error'] as const;

    // Act
    const result = statuses.map(getSessionStatusMessage);

    // Assert
    expect(result).toEqual(['Checking session…', 'Your session could not be checked.']);
  });
});
