export type { User } from '@/common/api';

// Kept per page on purpose: the login and sign-up request bodies may diverge.
export interface UserCredentials {
	name: string;
	password: string;
}
