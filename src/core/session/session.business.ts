import type { LoadStatus } from '@/common/components/load-status';

// There is no 'ready': once the answer is in, the status line is replaced by the page or by the login
export type SessionStatus = Exclude<LoadStatus, 'ready'>;

export const getSessionStatusMessage = (status: SessionStatus): string => (
  status === 'loading' ? 'Checking session…' : 'Your session could not be checked.'
);
