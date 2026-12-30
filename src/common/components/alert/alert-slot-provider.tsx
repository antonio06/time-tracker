import React from 'react';
import { AlertSlotContext } from './alert-slot-context';

interface Props {
  // Goes above the slot, inside the provider so its own alerts are shown in the slot too
  header?: React.ReactNode;
  children: React.ReactNode;
}

// Renders the slot where the alerts of the header and of the children are shown. It goes before the
// children, so the close button comes before the content in the Tab order, and it must be left out of
// whatever scrolls, so a message is never off screen
export const AlertSlotProvider: React.FC<Props> = ({ header, children }) => {
  const [slot, setSlot] = React.useState<HTMLDivElement | null>(null);

  return (
    <AlertSlotContext.Provider value={slot}>
      {header}
      <div ref={setSlot} />
      {children}
    </AlertSlotContext.Provider>
  );
};
