import React from "react";
import { Navigate } from "react-router-dom";
import { switchRoutes } from "./routes";
import { useUserContext } from "@/common/context";
import { SessionGate } from "@/core/session";

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	const { user, isSessionKnown } = useUserContext();
	if (user?.name && user?.id) {
		return <>{children}</>;
	}
	// Only the private routes ask for the session: the public ones never wait for it
	if (!isSessionKnown) {
		return <SessionGate />;
	}
	return <Navigate to={switchRoutes.root} replace />;
};