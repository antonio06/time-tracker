import { createContext, useContext } from 'react';

interface UnsavedChangesContextProps {
	isDirty: boolean;
	setIsDirty: (isDirty: boolean) => void;
	// isDirty as it is right now, also before the next render
	hasUnsavedChanges: () => boolean;
	// A save is in flight: leaving the page now would leave it without an owner, so it can't be done
	isSaving: boolean;
	setIsSaving: (isSaving: boolean) => void;
}

export const UnsavedChangesContext = createContext<UnsavedChangesContextProps | null>(null);

export const useUnsavedChangesContext = () => {
	const context = useContext(UnsavedChangesContext);
	return {
		isDirty: context?.isDirty ?? false,
		setIsDirty: context?.setIsDirty ?? (() => { }),
		hasUnsavedChanges: context?.hasUnsavedChanges ?? (() => false),
		isSaving: context?.isSaving ?? false,
		setIsSaving: context?.setIsSaving ?? (() => { }),
	};
};