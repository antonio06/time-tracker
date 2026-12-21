import * as vm from './create-account.vm';
import { isPasswordTooShort, MIN_PASSWORD_LENGTH } from '@/common/helpers';

export const validateUserCredentials = (userCredentials: vm.UserCredentials) => {
	let errors: string = '';

	if (!userCredentials.username) {
		errors += "Username is required\n";
	}

	if (!userCredentials.password) {
		errors += "Password is required\n";
	} else if (isPasswordTooShort(userCredentials.password)) {
		errors += `Password must have at least ${MIN_PASSWORD_LENGTH} characters\n`;
	}

	if (userCredentials.password !== userCredentials.confirmPassword) {
		errors += "Passwords do not match\n";
	}

	return errors;
};