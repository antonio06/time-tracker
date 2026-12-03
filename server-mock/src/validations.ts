import type * as model from './api-model';

// The PUT replaces every task of the month in the query with the body. A task of another month
// would be duplicated in its own month, and the month of the query would lose the tasks it had.
// An empty body is valid: it means that every task of the month was deleted
export const isDashboardOfPeriod = (dashboard: unknown, monthId: number, yearId: number): dashboard is model.Dashboard[] => (
  Array.isArray(dashboard) && dashboard.every((task) => task?.monthId === monthId && task?.yearId === yearId)
);
