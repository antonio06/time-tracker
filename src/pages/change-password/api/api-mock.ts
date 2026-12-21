import * as model from './api-model';
import { readJsonResponse } from '@/common/helpers';

const baseUrl = `${import.meta.env.VITE_BASE_URL}/api/change-password`;

export const changePasswordMock = async (userId: number, passwordChange: model.PasswordChangeModel): Promise<boolean> => {
  const response = await fetch(`${baseUrl}?userId=${userId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(passwordChange),
  });

  return readJsonResponse<boolean>(response);
};
