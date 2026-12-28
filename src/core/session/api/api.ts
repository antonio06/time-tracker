import * as model from './api-model';
import { getMeMock, logoutMock } from './api-mock';
import { getMeReal, logoutReal } from './api-real';

export const getMe = async (): Promise<model.User | null> => {
  if (import.meta.env.VITE_IS_MOCK === 'true') {
    return getMeMock();
  } else {
    return getMeReal();
  }
};

export const logout = async (): Promise<boolean> => {
  if (import.meta.env.VITE_IS_MOCK === 'true') {
    return logoutMock();
  } else {
    return logoutReal();
  }
};
