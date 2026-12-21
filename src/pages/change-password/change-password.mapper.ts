import * as model from './api/api-model';
import * as vm from './change-password.vm';

// The repetition is only checked in the form: it is not sent
export const mapPasswordFormToModel = (form: vm.PasswordFormVm): model.PasswordChangeModel => ({
  currentPassword: form.currentPassword,
  newPassword: form.newPassword,
});
