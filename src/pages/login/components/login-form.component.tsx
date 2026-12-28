import React from 'react';
import * as vm from '../login.vm';
import classes from './login-form.module.css';

interface Props {
	user: vm.UserCredentials;
	isUnavailable: boolean;
	// Id of the message that says why the button is unavailable
	statusId: string;
	onUserChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
	onSubmit: (e: React.SubmitEvent<HTMLFormElement>) => void;
}

export const LoginForm: React.FC<Props> = ({ user, isUnavailable, statusId, onUserChange, onSubmit }) => {
	return (
		<form className={classes.form} onSubmit={onSubmit}>
			<input
				name="username"
				className={classes.user}
				type="text"
				autoComplete="username"
				placeholder="Username"
				value={user.username}
				onChange={onUserChange}
			/>
			<input
				name="password"
				className={classes.password}
				type="password"
				autoComplete="current-password"
				placeholder="Password"
				value={user.password}
				onChange={onUserChange}
			/>
			{/* aria-disabled, not disabled, so the button keeps the focus */}
			<button className={classes.loginButton} type="submit" aria-disabled={isUnavailable || undefined} aria-describedby={isUnavailable ? statusId : undefined}>Login</button>
		</form>
	);
};