import * as vm from './change-password.vm';
import { isPasswordTooShort, MIN_PASSWORD_LENGTH } from '@/common/helpers';

// One line per problem, or an empty string. Whether the current password is right is up to the server
export const validatePasswordForm = (form: vm.PasswordFormVm): string => {
  let errors = '';

  if (!form.currentPassword) {
    errors += 'Current password is required\n';
  }

  if (!form.newPassword) {
    errors += 'New password is required\n';
  } else if (isPasswordTooShort(form.newPassword)) {
    errors += `New password must have at least ${MIN_PASSWORD_LENGTH} characters\n`;
  } else if (form.newPassword === form.currentPassword) {
    errors += 'New password must be different from the current one\n';
  }

  if (form.newPassword !== form.confirmPassword) {
    errors += 'Passwords do not match\n';
  }

  return errors;
};
