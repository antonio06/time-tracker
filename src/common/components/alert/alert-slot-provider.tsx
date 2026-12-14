import React from 'react';
import { AlertSlotContext } from './alert-slot-context';

interface Props {
  children: React.ReactNode;
}

// Renders the slot where the alerts of the children are shown. It goes before them, so the close
// button comes before the content in the Tab order, and it must be left out of whatever scrolls,
// so a message is never off screen
export const AlertSlotProvider: React.FC<Props> = ({ children }) => {
  const [slot, setSlot] = React.useState<HTMLDivElement | null>(null);

  return (
    <AlertSlotContext.Provider value={slot}>
      <div ref={setSlot} />
      {children}
    </AlertSlotContext.Provider>
  );
};
