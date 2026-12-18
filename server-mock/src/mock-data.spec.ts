import { getInitialWorkers } from './mock-data';

describe('mock-data specs', () => {
  describe('getInitialWorkers', () => {
    it('Should return user1 with the tasks of the mock data', () => {
      // Arrange

      // Act
      const result = getInitialWorkers();

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].name).toEqual('user1');
      expect(result[0].dashboard.length).toBeGreaterThan(0);
    });

    it('Should return the same data on every call', () => {
      // Arrange

      // Act
      const first = getInitialWorkers();
      const second = getInitialWorkers();

      // Assert
      expect(second).toEqual(first);
    });

    it('Should return a copy that keeps the next call from seeing what was done to it', () => {
      // Arrange
      const first = getInitialWorkers();
      const originalTaskCount = first[0].dashboard.length;
      const originalHours = first[0].dashboard[0].workedHours[1].value;

      // Act
      first[0].dashboard.pop();
      first[0].dashboard[0].workedHours[1].value = 99;
      first.push({ id: 2, name: 'user2', password: 'x', dashboard: [] });
      const second = getInitialWorkers();

      // Assert
      expect(second).toHaveLength(1);
      expect(second[0].dashboard).toHaveLength(originalTaskCount);
      expect(second[0].dashboard[0].workedHours[1].value).toEqual(originalHours);
    });
  });
});
