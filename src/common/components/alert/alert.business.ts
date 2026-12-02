export type AlertRole = 'alert' | 'status';

// Errors and warnings (alert) interrupt the screen reader. A success message (status)
// waits until it finishes what it is reading
export const getAlertRole = (isSuccess: boolean): AlertRole => (isSuccess ? 'status' : 'alert');
