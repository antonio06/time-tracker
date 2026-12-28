interface Route {
	login: string;
	createAccount: string;
	changePassword: string;
	me: string;
	logout: string;
	baseUrl: string;
	summary: string;
	years: string;
	holidays: string;
	reset: string;
}

export const routes: Route = {
	login: "/api/login",
	createAccount: "/api/create-account",
	changePassword: "/api/change-password",
	me: "/api/me",
	logout: "/api/logout",
	baseUrl: "/api/dashboard",
	summary: "/api/summary",
	years: "/api/years",
	holidays: "/api/holidays",
	reset: "/api/test/reset",
};