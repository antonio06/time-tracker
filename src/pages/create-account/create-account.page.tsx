import React from 'react';
import { CreateAccountForm } from './components/create-account-form.component';
import { validateUserCredentials } from './create-account.validations';
import { Alert, useHideMessage } from '@/common/components/alert';
import { LoadStatusLine } from '@/common/components/load-status';
import * as vm from './create-account.vm';
import { mapUserToUserCredentials, mapUserModelToUserVm } from './create-account.mapper';
import { createAccount } from './api';
import { useNavigate } from 'react-router-dom';
import { useUserContext } from '@/common/context';
import { switchRoutes } from '@/core/router'
import classes from './create-account.module.css';

export const CreateAccountPage: React.FC = () => {
	const [userCredentials, setUserCredentials] = React.useState<vm.UserCredentials>(vm.createAccountInitialValues);
	const { message, isSuccess, isVisible, alertId, hideAlert, closeAlert } = useHideMessage();
	const navigate = useNavigate();
	const { setUser, isLoggingOut } = useUserContext();
	const statusId = React.useId();

	const handleCreateAccount = (event: React.SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		// Like the login: the answer of a pending logout would throw out the new account. Enter submits too
		if (isLoggingOut) {
			return;
		}
		const errors = validateUserCredentials(userCredentials);
		if (Object.keys(errors).length > 0) {
			hideAlert(errors, false, true);
		} else {
			const userCredentialsMapped = mapUserToUserCredentials(userCredentials);
			// The error of the previous attempt is not about this one
			closeAlert();
			createAccount(userCredentialsMapped)
				.then((result) => {
					setUser(mapUserModelToUserVm(result));
					navigate(switchRoutes.timeTracker);
				})
				.catch((error) => {
					hideAlert(`Failed to create account: ${error.message}`, false, true);
				});
		}
	};

	const handleUserChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const { name, value } = event.target;
		setUserCredentials((prev) => ({
			...prev,
			[name]: value
		}));
	};

	return (
		<>
			<div className={classes.createAccount}>
				<h1>Create Account</h1>
				<LoadStatusLine id={statusId} status={isLoggingOut ? 'loading' : 'ready'} message={isLoggingOut ? 'Logging out…' : ''} />
				<CreateAccountForm userCredentials={userCredentials} isUnavailable={isLoggingOut} statusId={statusId} onCreateAccount={handleCreateAccount} onUserChange={handleUserChange} />
			</div>
			<Alert message={message} isSuccess={isSuccess} isVisible={isVisible} alertId={alertId} onClose={closeAlert} />
		</>
	);
};