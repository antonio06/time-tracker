import { validatePasswordForm } from './change-password.validations';
import * as vm from './change-password.vm';

describe('validatePasswordForm', () => {
  it('Should return no errors for a valid change', () => {
    // Arrange
    const form: vm.PasswordFormVm = { currentPassword: 'test', newPassword: 'secret123', confirmPassword: 'secret123' };

    // Act
    const errors = validatePasswordForm(form);

    // Assert
    expect(errors).toBe('');
  });

  it('Should ask for the current and the new password when they are empty', () => {
    // Arrange
    const form: vm.PasswordFormVm = { currentPassword: '', newPassword: '', confirmPassword: '' };

    // Act
    const errors = validatePasswordForm(form);

    // Assert
    expect(errors).toBe('Current password is required\nNew password is required\n');
  });

  it('Should reject a new password of 7 characters', () => {
    // Arrange
    const form: vm.PasswordFormVm = { currentPassword: 'test', newPassword: 'secret1', confirmPassword: 'secret1' };

    // Act
    const errors = validatePasswordForm(form);

    // Assert
    expect(errors).toBe('New password must have at least 8 characters\n');
  });

  it('Should reject a new password equal to the current one', () => {
    // Arrange
    const form: vm.PasswordFormVm = { currentPassword: 'secret123', newPassword: 'secret123', confirmPassword: 'secret123' };

    // Act
    const errors = validatePasswordForm(form);

    // Assert
    expect(errors).toBe('New password must be different from the current one\n');
  });

  it('Should reject a repetition that does not match', () => {
    // Arrange
    const form: vm.PasswordFormVm = { currentPassword: 'test', newPassword: 'secret123', confirmPassword: 'secret124' };

    // Act
    const errors = validatePasswordForm(form);

    // Assert
    expect(errors).toBe('Passwords do not match\n');
  });
});
