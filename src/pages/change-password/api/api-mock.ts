import * as model from './api-model';
import { getSessionHeaders, readJsonResponse } from '@/common/helpers';

const baseUrl = '/api/change-password';

export const changePasswordMock = async (userId: number, passwordChange: model.PasswordChangeModel): Promise<boolean> => {
  const response = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      ...getSessionHeaders(userId),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(passwordChange),
  });

  return readJsonResponse<boolean>(response);
};
