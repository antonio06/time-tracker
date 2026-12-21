import React from "react";
import { createBrowserRouter, createRoutesFromElements, Route, RouterProvider } from "react-router-dom";
import { ProtectedRoute } from "./protected-router.component";
import { switchRoutes } from "./routes";
import { LoginScene, NotFoundScene, TimeTrackerScene, CreateAccountScene, YearlySummaryScene, ChangePasswordScene } from "@/scenes";
import { TimeProvider, UserProvider } from "@/common/context";

// A data router, which useBlocker needs to stop the browser's Back and Forward buttons
const createAppRouter = () => createBrowserRouter(createRoutesFromElements(
	<>
		<Route path={switchRoutes.root} element={<LoginScene />} />
		<Route path={switchRoutes.timeTracker} element={<ProtectedRoute><TimeTrackerScene /></ProtectedRoute>} />
		<Route path={switchRoutes.yearlySummary} element={<ProtectedRoute><YearlySummaryScene /></ProtectedRoute>} />
		<Route path={switchRoutes.createAccount} element={<CreateAccountScene />} />
		<Route path={switchRoutes.changePassword} element={<ProtectedRoute><ChangePasswordScene /></ProtectedRoute>} />
		<Route path="*" element={<NotFoundScene />} />
	</>
));

// Created once, on the first render and not on import: it needs window, and the specs that import
// switchRoutes through the barrel load this module too
let appRouter: ReturnType<typeof createAppRouter> | undefined;
const getAppRouter = () => (appRouter ??= createAppRouter());

// TimeProvider wraps every route so the time tracker and the yearly summary share the same month and year
export const RouterComponent: React.FC = () => {
	return (
		<UserProvider>
			<TimeProvider>
				<RouterProvider router={getAppRouter()} />
			</TimeProvider>
		</UserProvider>
	);
};
