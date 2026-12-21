import { isPasswordTooShort, MIN_PASSWORD_LENGTH } from './password-helpers';

describe('isPasswordTooShort', () => {
  it('Should reject a password one character shorter than the minimum', () => {
    // Arrange
    const password = 'a'.repeat(MIN_PASSWORD_LENGTH - 1);

    // Act
    const result = isPasswordTooShort(password);

    // Assert
    expect(result).toBe(true);
  });

  it('Should accept a password with the minimum length', () => {
    // Arrange
    const password = 'a'.repeat(MIN_PASSWORD_LENGTH);

    // Act
    const result = isPasswordTooShort(password);

    // Assert
    expect(result).toBe(false);
  });

  it('Should require at least 8 characters', () => {
    // Arrange
    const expected = 8;

    // Act
    const minimum = MIN_PASSWORD_LENGTH;

    // Assert
    expect(minimum).toBe(expected);
  });
});
