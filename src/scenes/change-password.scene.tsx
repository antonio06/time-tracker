import React from "react";
import { ChangePasswordPage } from '@/pages';
import { AppLayout } from '@/layouts';

export const ChangePasswordScene: React.FC = () => {
	const isLoggedIn = true;
	return (
		<AppLayout isLoggedIn={isLoggedIn}>
			<ChangePasswordPage />
		</AppLayout>
	);
};
