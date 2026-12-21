import type * as model from './api-model';

// The PUT replaces every task of the month in the query with the body. A task of another month
// would be duplicated in its own month, and the month of the query would lose the tasks it had.
// An empty body is valid: it means that every task of the month was deleted
export const isDashboardOfPeriod = (dashboard: unknown, monthId: number, yearId: number): dashboard is model.Dashboard[] => (
  Array.isArray(dashboard) && dashboard.every((task) => task?.monthId === monthId && task?.yearId === yearId)
);

// The app has the same rule, but the mock is a separate package and can't rely on what a client checked
export const MIN_PASSWORD_LENGTH = 8;

export const isPasswordLongEnough = (password: unknown): boolean => (
  typeof password === 'string' && password.length >= MIN_PASSWORD_LENGTH
);

export const isPasswordChange = (body: unknown): body is model.PasswordChange => {
  const change = body as Partial<model.PasswordChange> | null | undefined;
  return typeof change?.currentPassword === 'string' && change.currentPassword !== ''
    && typeof change.newPassword === 'string' && change.newPassword !== '';
};

// Why the password can't be changed, or null if it can. The current password goes first, so
// nothing else is answered to someone who does not know it
export const getPasswordChangeError = (change: model.PasswordChange, storedPassword: string): string | null => {
  if (change.currentPassword !== storedPassword) {
    return 'Current password is wrong';
  }
  if (!isPasswordLongEnough(change.newPassword)) {
    return `New password must have at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (change.newPassword === storedPassword) {
    return 'New password must be different from the current one';
  }
  return null;
};
