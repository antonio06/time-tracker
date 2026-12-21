export interface PasswordFormVm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export const emptyPasswordForm: PasswordFormVm = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};
