// API models shared by several pages. Each page re-exports the ones it uses from its own api/api-model.ts.
export interface DashboardModel {
  id: number;
  task: string;
  monthId: number;
  yearId: number;
  workedHours: WorkedHoursModel[];
}

export interface WorkedHoursModel {
  value: number;
  taskId: number;
  dateId: number;
}

export interface User {
  id: number;
  name: string;
}
