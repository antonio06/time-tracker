import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { getDefaultUser, useUserContext, useUnsavedChangesContext } from '@/common/context';
import { Alert, useHideMessage } from '@/common/components/alert';
import { logout as endSession } from '@/core/session';
import classes from './header.module.css';
import userIcon from '@/assets/user.svg';
import logoutIcon from '@/assets/logout.svg';
import { switchRoutes } from '@/core/router';

export const Header: React.FC = () => {
	const { user, setUser, isLoggingOut, setIsLoggingOut } = useUserContext();
	const { isDirty, setIsDirty, isSaving } = useUnsavedChangesContext();
	const { message, isSuccess, isVisible, alertId, hideAlert, closeAlert } = useHideMessage();

	const navigate = useNavigate();
	const logout = () => {
		// A pending save can't be left behind. The page's status line says why ("Saving…")
		if (isSaving || isLoggingOut) {
			return;
		}
		if (isDirty && !window.confirm('You have unsaved changes. Do you want to log out anyway?')) {
			return;
		}
		// The error of the previous attempt is not about this one
		closeAlert();
		setIsLoggingOut(true);
		// The user only leaves once the server has deleted the session: otherwise a reload would bring it back.
		// The answer is applied even if the page was changed meanwhile and this header is gone: the user and
		// the router are the ones of the whole app. Only the alert of a failure is lost then
		endSession().then(() => {
			// Read at once by the route blocker of the page. If it still saw unsaved changes, it would refuse the
			// navigation below, and the login would only be reached through the redirect of ProtectedRoute
			setIsDirty(false);
			setUser(getDefaultUser());
			// Only from a private page. Back may have led to the login and on to the sign-up, where what is typed
			// would be lost
			const privatePaths = [switchRoutes.timeTracker, switchRoutes.yearlySummary, switchRoutes.changePassword];
			if (privatePaths.includes(window.location.pathname)) {
				navigate(switchRoutes.root);
			}
		}).catch((error) => {
			// Also after a timeout. The session may or may not be gone, and logging out again is safe
			hideAlert(`Failed to log out: ${error.message}`, false, true);
		}).finally(() => {
			// Whatever happened: left on, the time tracker would stay blocked after logging in again
			setIsLoggingOut(false);
		});
	}
	const getLogoutLabel = () => {
		if (isLoggingOut) {
			return 'Log out (logging out)';
		}
		return isSaving ? 'Log out (not available while saving)' : 'Log out';
	};
	return (
		<>
			<div className={classes.header}>
				<div className={classes.user}>
					<img src={userIcon} alt="User Icon" className={classes.icon} />
					<p>{user.name}</p>
				</div>
				<div className={classes.actions}>
					{/* No onClick: the route blocker of the time tracker guards the unsaved changes and the pending save */}
					{/* NavLink for its aria-current="page" when this is the page on screen */}
					<NavLink to={switchRoutes.changePassword} className={classes.changePasswordLink}>Change password</NavLink>
					{/* aria-disabled, not disabled, so the button keeps the focus. The name gives the reason */}
					<button type="button" className={classes.logoutButton} aria-label={getLogoutLabel()} aria-disabled={isSaving || isLoggingOut || undefined} onClick={logout}>
						<img src={logoutIcon} alt="" className={classes.icon} />
					</button>
				</div>
			</div>
			<Alert message={message} isSuccess={isSuccess} isVisible={isVisible} alertId={alertId} onClose={closeAlert} />
		</>
	);
};