import React from 'react';
import { UnsavedChangesContext } from './unsaved-changes-context';

export const UnsavedChangesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	const [isDirty, setIsDirtyState] = React.useState(false);
	const [isSaving, setIsSaving] = React.useState(false);

	// Also in a ref, updated at once: logout discards the changes and navigates in the same event, so the
	// route blocker of the page is asked before any render
	const isDirtyRef = React.useRef(false);
	const setIsDirty = React.useCallback((value: boolean) => {
		isDirtyRef.current = value;
		setIsDirtyState(value);
	}, []);
	const hasUnsavedChanges = React.useCallback(() => isDirtyRef.current, []);

	// A save with no changes has a request in flight too, and closing the tab would cut it
	const shouldWarnOnClose = isDirty || isSaving;
	React.useEffect(() => {
		if (!shouldWarnOnClose) return;
		const handler = (e: BeforeUnloadEvent) => e.preventDefault();
		window.addEventListener('beforeunload', handler);
		return () => window.removeEventListener('beforeunload', handler);
	}, [shouldWarnOnClose]);

	return (
		<UnsavedChangesContext.Provider value={{ isDirty, setIsDirty, hasUnsavedChanges, isSaving, setIsSaving }}>
			{children}
		</UnsavedChangesContext.Provider>
	);
};
