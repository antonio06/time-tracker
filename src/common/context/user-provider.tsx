import React from 'react';
import { UserContext, getDefaultUser, type User } from './user-context';

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	const [user, setUserState] = React.useState<User>(getDefaultUser());
	const [isSessionKnown, setIsSessionKnown] = React.useState(false);
	const [isLoggingOut, setIsLoggingOut] = React.useState(false);

	// Any change of user settles it: login, sign-up, logout or the answer about the session of the server.
	// Stable, as SessionGate asks for the session in an effect that depends on it
	const setUser = React.useCallback((newUser: User) => {
		setUserState(newUser);
		setIsSessionKnown(true);
	}, []);

	return (
		<UserContext.Provider value={{ user, setUser, isSessionKnown, isLoggingOut, setIsLoggingOut }}>
			{children}
		</UserContext.Provider>
	)
}