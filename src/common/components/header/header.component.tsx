import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useUserContext, useUnsavedChangesContext } from '@/common/context';
import classes from './header.module.css';
import userIcon from '@/assets/user.svg';
import logoutIcon from '@/assets/logout.svg';
import { switchRoutes } from '@/core/router';

export const Header: React.FC = () => {
	const userContext = useUserContext();
	const { isDirty, setIsDirty, isSaving } = useUnsavedChangesContext();

	const navigate = useNavigate();
	const logout = () => {
		// A pending save can't be left behind. The page's status line says why ("Saving…")
		if (isSaving) {
			return;
		}
		if (isDirty && !window.confirm('You have unsaved changes. Do you want to log out anyway?')) {
			return;
		}
		// Read at once by the route blocker of the page. If it still saw unsaved changes, it would refuse the
		// navigation below, and the login would only be reached through the redirect of ProtectedRoute
		setIsDirty(false);
		userContext.setUser({ id: 0, name: '' });
		navigate(switchRoutes.root);
	}
	return (
		<div className={classes.header}>
			<div className={classes.user}>
				<img src={userIcon} alt="User Icon" className={classes.icon} />
				<p>{userContext.user.name}</p>
			</div>
			<div className={classes.actions}>
				{/* No onClick: the route blocker of the time tracker guards the unsaved changes and the pending save */}
				{/* NavLink for its aria-current="page" when this is the page on screen */}
				<NavLink to={switchRoutes.changePassword} className={classes.changePasswordLink}>Change password</NavLink>
				{/* aria-disabled, not disabled, so the button keeps the focus. The name gives the reason */}
				<button type="button" className={classes.logoutButton} aria-label={isSaving ? 'Log out (not available while saving)' : 'Log out'} aria-disabled={isSaving || undefined} onClick={logout}>
					<img src={logoutIcon} alt="" className={classes.icon} />
				</button>
			</div>
		</div>
	);
};