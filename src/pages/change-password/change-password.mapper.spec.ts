import { mapPasswordFormToModel } from './change-password.mapper';
import * as vm from './change-password.vm';

describe('mapPasswordFormToModel', () => {
  it('Should send the current and the new password, without the repetition', () => {
    // Arrange
    const form: vm.PasswordFormVm = { currentPassword: 'test', newPassword: 'secret123', confirmPassword: 'secret123' };

    // Act
    const result = mapPasswordFormToModel(form);

    // Assert
    expect(result).toStrictEqual({ currentPassword: 'test', newPassword: 'secret123' });
  });
});
