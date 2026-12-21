// Shared by every form that sets a new password. The mock server checks its own copy of this rule
export const MIN_PASSWORD_LENGTH = 8;

export const isPasswordTooShort = (password: string): boolean => password.length < MIN_PASSWORD_LENGTH;
