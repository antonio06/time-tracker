import React from 'react';
import type { LoadStatus } from './load-status.business';
import classes from './load-status.module.css';

interface Props {
  // Lets the unavailable actions point to the message that explains why (aria-describedby)
  id?: string;
  // 'saving' is for the pages that also write, like the time tracker
  status: LoadStatus | 'saving';
  message: string;
  // Only for the pages that load data: without it there is no Retry button
  onRetry?: () => void;
  // Centered by default
  align?: 'start';
}

// The live region stays mounted, so screen readers announce every change of its text (see Alert).
// Once the data is loaded there is nothing to show, but it is still announced
export const LoadStatusLine: React.FC<Props> = ({ id, status, message, onRetry, align }) => {
  const messageRef = React.useRef<HTMLParagraphElement>(null);

  const handleRetryClick = () => {
    // The button disappears while loading: without this, the focus would be lost
    messageRef.current?.focus();
    onRetry?.();
  };

  const messageClass = status === 'ready' ? classes.visuallyHidden : classes.message;

  return (
    <div className={`${classes.container} ${align === 'start' ? classes.alignStart : ''}`}>
      <p id={id} ref={messageRef} role="status" tabIndex={-1} className={`${messageClass} ${status === 'error' ? classes.error : ''}`}>
        {message}
      </p>
      {status === 'error' && onRetry && (
        <button type="button" className={classes.retryButton} onClick={handleRetryClick}>Retry</button>
      )}
    </div>
  );
};
