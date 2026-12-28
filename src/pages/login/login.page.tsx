import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LoginForm } from './components/login-form.component';
import * as vm from './login.vm';
import { login } from './api/api';
import { mapUserToUserCredentials, mapUserModelToUserVm } from './login.mapper';
import { validateUserCredentials } from './login.validations';
import { Alert, useHideMessage } from '@/common/components/alert';
import { LoadStatusLine } from '@/common/components/load-status';
import { useUserContext } from '@/common/context';
import { switchRoutes } from '@/core/router';
import classes from './login.module.css';

export const LoginPage: React.FC = () => {
	const [userCredentials, setUserCredentials] = React.useState<vm.UserCredentials>(vm.emptyUser);
	const { setUser, isLoggingOut } = useUserContext();
	const statusId = React.useId();
	const { message, isSuccess, isVisible, alertId, hideAlert, closeAlert } = useHideMessage();
	const navigate = useNavigate();

	const handleUserChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const { name, value } = e.target;
		setUserCredentials({ ...userCredentials, [name]: value });
	};

	const handleLogin = (e: React.SubmitEvent<HTMLFormElement>) => {
		e.preventDefault();
		// A logout is still pending (Back led here meanwhile): its answer would throw out whoever logs in now,
		// and delete their cookie. Checked here, as Enter submits too
		if (isLoggingOut) {
			return;
		}
		const errors = validateUserCredentials(userCredentials);
		if (Object.keys(errors).length > 0) {
			hideAlert(errors, false, true);
		} else {
			const modelCredentials = mapUserToUserCredentials(userCredentials);
			// The error of the previous attempt is not about this one
			closeAlert();

			login(modelCredentials).then((apiUser) => {
				if (apiUser) {
					const userVm = mapUserModelToUserVm(apiUser);
					setUser(userVm);
					navigate(switchRoutes.timeTracker);
				} else {
					hideAlert('Wrong credentials', false, true);
				}
			}).catch((error) => {
				hideAlert(`An error occurred: ${error.message}`, false, true);
			});
		}
	};

	return (
		<>
			<div className={classes.login}>
				<h1>Login</h1>
				<LoadStatusLine id={statusId} status={isLoggingOut ? 'loading' : 'ready'} message={isLoggingOut ? 'Logging out…' : ''} />
				<LoginForm user={userCredentials} isUnavailable={isLoggingOut} statusId={statusId} onUserChange={handleUserChange} onSubmit={handleLogin} />
				<Link to={switchRoutes.createAccount} className={classes.createAccountLink}>Create Account</Link>
			</div>
			<Alert message={message} isSuccess={isSuccess} isVisible={isVisible} alertId={alertId} onClose={closeAlert} />
		</>
	);
};