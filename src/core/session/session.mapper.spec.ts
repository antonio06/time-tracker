import { mapUserModelToUserVm } from './session.mapper';

describe('session mapper specs', () => {
  it('Should map the user of the API to the user of the context', () => {
    // Arrange
    const user = { id: 1, name: 'user1' };

    // Act
    const result = mapUserModelToUserVm(user);

    // Assert
    expect(result).toEqual({ id: 1, name: 'user1' });
  });
});
