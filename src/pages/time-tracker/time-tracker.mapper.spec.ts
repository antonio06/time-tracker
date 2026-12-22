import * as model from './api/api-model';
import * as vm from '@/common/model';
import { mapToVm, createEmptyTrack, mapYearsToVm, mapHolidaysToVm } from './time-tracker.mapper';

describe('time tracker mapper specs', () => {
  describe('mapHolidaysToVm', () => {
    it('Should return the dates of the server as a set', () => {
      // Arrange
      const holidays = ['2026-01-01', '2026-12-25'];

      // Act
      const result = mapHolidaysToVm(holidays);

      // Assert
      expect([...result]).toEqual(['2026-01-01', '2026-12-25']);
      expect(result.has('2026-01-01')).toBe(true);
      expect(result.has('2026-01-02')).toBe(false);
    });

    it('Should return an empty set when the response is not a list', () => {
      // Arrange
      const holidays = null as unknown as string[];

      // Act
      const result = mapHolidaysToVm(holidays);

      // Assert
      expect(result.size).toBe(0);
    });
  });

  describe('mapYearsToVm', () => {
    it('Should return a copy of the years of the server', () => {
      // Arrange
      const years = [2025, 2026];

      // Act
      const result = mapYearsToVm(years);

      // Assert
      expect(result).toEqual([2025, 2026]);
      expect(result).not.toBe(years);
    });

    it('Should return an empty array when the response is not a list', () => {
      // Arrange
      const years = null as unknown as number[];

      // Act
      const result = mapYearsToVm(years);

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe('mapToVm', () => {
    it('Should return a empty array when feed a empty array', () => {
      // Arrange
      const value: model.DashboardModel[] = [];

      // Act
      const result = mapToVm(value);

      // Assert
      expect(result).toEqual([]);
    });

    it('Should return a view model Dashboard array when feed a model Dashboard', () => {
      // Arrange

      const dashboard: model.DashboardModel[] = [
        {
          id: 1,
          task: 'Task 1',
          monthId: 1,
          yearId: 2024,
          workedHours: [
            { value: 0.00, taskId: 1, dateId: 0 },
            { value: 0.50, taskId: 1, dateId: 1 },
          ],
        },
      ];

      const expectedResult: vm.DashboardVm[] = [
        {
          id: 1,
          task: 'Task 1',
          monthId: 1,
          yearId: 2024,
          workedHours: [
            { value: 0.00, taskId: 1, dateId: 0 },
            { value: 0.50, taskId: 1, dateId: 1 },
          ],
        },
      ];

      // Act
      const result = mapToVm(dashboard);

      // Assert
      expect(result).toEqual(expectedResult);
    });
  });

  describe('createEmptyTrack', () => {
    const mockTimestamp = 1704067200000;
    const mockRandom = 0.5;

    beforeEach(() => {
      vi.spyOn(Date, 'now').mockReturnValue(mockTimestamp);
      vi.spyOn(Math, 'random').mockReturnValue(mockRandom);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('Should create an empty track with one day when number of days is one', () => {
      // Arrange
      const numberOfDays = 1;
      const month = 1;
      const year = 2024;

      const expectedId = mockTimestamp + mockRandom;

      const expectedResult: vm.DashboardVm = {
        id: expectedId,
        task: '',
        monthId: 1,
        yearId: 2024,
        workedHours: [
          { value: 0.00, taskId: expectedId, dateId: 0 },
        ],
      };

      // Act
      const result = createEmptyTrack(numberOfDays, month, year);

      // Assert
      expect(result).toEqual(expectedResult);
    });

    it('Should create an empty track with zero days when number of days is zero', () => {
      // Arrange
      const numberOfDays = 0;
      const month = 1;
      const year = 2024;

      const expectedId = mockTimestamp + mockRandom;

      const expectedResult: vm.DashboardVm = {
        id: expectedId,
        task: '',
        monthId: month,
        yearId: year,
        workedHours: [],
      };

      // Act
      const result = createEmptyTrack(numberOfDays, month, year);

      // Assert
      expect(result).toEqual(expectedResult);
    });

    it('Should create an empty track with the specified number of days', () => {
      // Arrange
      const numberOfDays = 3;
      const month = 1;
      const year = 2024;

      const expectedId = mockTimestamp + mockRandom;

      const expectedResult: vm.DashboardVm = {
        id: expectedId,
        task: '',
        monthId: month,
        yearId: year,
        workedHours: [
          { value: 0.00, taskId: expectedId, dateId: 0 },
          { value: 0.00, taskId: expectedId, dateId: 1 },
          { value: 0.00, taskId: expectedId, dateId: 2 },
        ],
      };

      // Act
      const result = createEmptyTrack(numberOfDays, month, year);

      // Assert
      expect(result).toEqual(expectedResult);
    });
  });
});

