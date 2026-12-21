import * as model from './api-model';
import { changePasswordMock } from './api-mock';
import { changePasswordReal } from './api-real';

export const changePassword = async (userId: number, passwordChange: model.PasswordChangeModel): Promise<boolean> => {
  if (import.meta.env.VITE_IS_MOCK === 'true') {
    return changePasswordMock(userId, passwordChange);
  } else {
    return changePasswordReal(userId, passwordChange);
  }
};
