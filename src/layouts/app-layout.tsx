import React from 'react';
import { AlertSlotProvider, Header, Footer } from '@/common/components';
import classes from './app-layout.module.css';

interface Props {
	children: React.ReactNode;
	isLoggedIn: boolean;
}

export const AppLayout: React.FC<Props> = ({ children, isLoggedIn }) => {
	return (
		<div className={classes.appLayout}>
			{/* The alerts go below the header and outside main, which is what scrolls */}
			<AlertSlotProvider header={isLoggedIn && <Header />}>
				<main className={classes.content}>
					{children}
				</main>
			</AlertSlotProvider>
			<Footer />
		</div>
	);
};