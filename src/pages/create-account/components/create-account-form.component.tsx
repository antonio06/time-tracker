import React from 'react';
import * as vm from '../create-account.vm';
import classes from './create-account-form.module.css';

interface Props {
	userCredentials: vm.UserCredentials;
	isUnavailable: boolean;
	// Id of the message that says why the button is unavailable
	statusId: string;
	onCreateAccount: (event: React.SubmitEvent<HTMLFormElement>) => void;
	onUserChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

export const CreateAccountForm: React.FC<Props> = ({ userCredentials, isUnavailable, statusId, onCreateAccount, onUserChange }) => {
	return (
		<form className={classes.form} onSubmit={onCreateAccount}>
			<input
				name="username"
				className={classes.user}
				type="text"
				autoComplete="username"
				placeholder="Username"
				value={userCredentials.username}
				onChange={onUserChange}
			/>
			<input
				name="password"
				className={classes.password}
				type="password"
				autoComplete="new-password"
				placeholder="Password"
				value={userCredentials.password}
				onChange={onUserChange}
			/>
			<input
				name="confirmPassword"
				className={classes.password}
				type="password"
				autoComplete="new-password"
				placeholder="Confirm Password"
				value={userCredentials.confirmPassword}
				onChange={onUserChange}
			/>
			{/* aria-disabled, not disabled, so the button keeps the focus */}
			<button className={classes.createAccountButton} type="submit" aria-disabled={isUnavailable || undefined} aria-describedby={isUnavailable ? statusId : undefined}>Create Account</button>
		</form>
	);
};