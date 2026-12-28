import React from 'react';

export interface User {
	id: number,
	name: string;
}

export interface UserContextProps {
	user: User,
	setUser: (user: User) => void;
	// false until something has said who the user is, or that there is none: after a load of the page the
	// session of the server has not been asked for yet
	isSessionKnown: boolean;
	// A logout is waiting for the server. Here, and not in the header or in the page, as each page has its own
	// header: whatever page is on screen must know that the user is about to be gone
	isLoggingOut: boolean;
	setIsLoggingOut: (isLoggingOut: boolean) => void;
}

export const getDefaultUser = (): User => {
	return {
		id: 0,
		name: ''
	}
}

export const UserContext = React.createContext<UserContextProps | null>({
	user: getDefaultUser(),
	setUser: () => { },
	isSessionKnown: false,
	isLoggingOut: false,
	setIsLoggingOut: () => { },
})

export const useUserContext = () => {
	const userContext = React.useContext(UserContext);

	return {
		user: userContext?.user ?? getDefaultUser(),
		setUser: userContext?.setUser ?? (() => { }),
		isSessionKnown: userContext?.isSessionKnown ?? false,
		isLoggingOut: userContext?.isLoggingOut ?? false,
		setIsLoggingOut: userContext?.setIsLoggingOut ?? (() => { }),
	}
}