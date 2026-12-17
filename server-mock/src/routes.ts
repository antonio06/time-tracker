interface Route {
	login: string;
	createAccount: string;
	baseUrl: string;
	summary: string;
	years: string;
	reset: string;
}

export const routes: Route = {
	login: "/api/login",
	createAccount: "/api/create-account",
	baseUrl: "/api/dashboard",
	summary: "/api/summary",
	years: "/api/years",
	reset: "/api/test/reset",
};