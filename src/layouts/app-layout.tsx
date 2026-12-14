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
			{isLoggedIn && <Header />}
			{/* Outside main, which is what scrolls */}
			<AlertSlotProvider>
				<main className={classes.content}>
					{children}
				</main>
			</AlertSlotProvider>
			<Footer />
		</div>
	);
};