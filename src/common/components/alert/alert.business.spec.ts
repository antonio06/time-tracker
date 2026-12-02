import { getAlertRole } from './alert.business';

describe('alert business', () => {
  it('Should use the status role for a success message', () => {
    // Arrange
    const isSuccess = true;

    // Act
    const role = getAlertRole(isSuccess);

    // Assert
    expect(role).toBe('status');
  });

  it('Should use the alert role for an error or a warning', () => {
    // Arrange
    const isSuccess = false;

    // Act
    const role = getAlertRole(isSuccess);

    // Assert
    expect(role).toBe('alert');
  });
});
