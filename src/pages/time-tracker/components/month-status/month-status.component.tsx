import React from 'react';
import type { SheetStatus } from '@/pages/time-tracker/time-tracker.business';
import classes from './month-status.module.css';

interface Props {
  // Lets the unavailable actions point to the message that explains why (aria-describedby)
  id: string;
  status: SheetStatus;
  message: string;
  onRetry: () => void;
}

// The live region stays mounted, so screen readers announce every change of its text (see Alert).
// Once the month is loaded there is nothing to show, but it is still announced
export const MonthStatus: React.FC<Props> = ({ id, status, message, onRetry }) => {
  const messageRef = React.useRef<HTMLParagraphElement>(null);

  const handleRetryClick = () => {
    // The button disappears while loading: without this, the focus would be lost
    messageRef.current?.focus();
    onRetry();
  };

  const messageClass = status === 'ready' ? classes.visuallyHidden : classes.message;

  return (
    <div className={classes.container}>
      <p id={id} ref={messageRef} role="status" tabIndex={-1} className={`${messageClass} ${status === 'error' ? classes.error : ''}`}>
        {message}
      </p>
      {status === 'error' && (
        <button type="button" className={classes.retryButton} onClick={handleRetryClick}>Retry</button>
      )}
    </div>
  );
};
