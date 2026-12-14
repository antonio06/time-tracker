import React from 'react';

// The element where the alerts are shown. null outside an AlertSlotProvider, and until its
// element exists
export const AlertSlotContext = React.createContext<HTMLElement | null>(null);

export const useAlertSlot = () => React.useContext(AlertSlotContext);
