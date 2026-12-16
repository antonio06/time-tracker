import React from 'react';
import { UnsavedChangesContext } from './unsaved-changes-context';

export const UnsavedChangesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	const [isDirty, setIsDirty] = React.useState(false);
	const [isSaving, setIsSaving] = React.useState(false);

	// A save with no changes has a request in flight too, and closing the tab would cut it
	const shouldWarnOnClose = isDirty || isSaving;
	React.useEffect(() => {
		if (!shouldWarnOnClose) return;
		const handler = (e: BeforeUnloadEvent) => e.preventDefault();
		window.addEventListener('beforeunload', handler);
		return () => window.removeEventListener('beforeunload', handler);
	}, [shouldWarnOnClose]);

	return (
		<UnsavedChangesContext.Provider value={{ isDirty, setIsDirty, isSaving, setIsSaving }}>
			{children}
		</UnsavedChangesContext.Provider>
	);
};
