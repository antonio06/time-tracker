import React from 'react';
import { createPortal } from 'react-dom';
import { useAlertSlot } from './alert-slot-context';
import { getAlertRole } from './alert.business';
import classes from './alert.module.css';

interface Props {
  message: string;
  isSuccess: boolean;
  isVisible: boolean;
  // Changes on every new alert, also when the message is the same as the previous one
  alertId: number;
  onClose: () => void;
}

// Screen readers only announce reliably the changes of a live region that was already in the
// DOM, so both regions stay mounted and only their content changes. Neither has styles: empty,
// they take no space
export const Alert: React.FC<Props> = ({ message, isSuccess, isVisible, alertId, onClose }) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const slot = useAlertSlot();
  const activeRole = isVisible ? getAlertRole(isSuccess) : null;
  const boxClass = isVisible ? `${classes.box} ${isSuccess ? classes.success : classes.error}` : '';

  const handleCloseClick = () => {
    // The button disappears with the message: without this, the focus would be lost
    containerRef.current?.focus();
    onClose();
  };

  // The key replaces the paragraph on every new alert: without it a repeated message
  // would not change the DOM, and would not be announced again
  const content = <p key={alertId} className={classes.message}>{message}</p>;

  // The button is outside the live regions, so it is not announced as part of the message
  const alert = (
    <div ref={containerRef} tabIndex={-1} className={`${classes.container} ${boxClass}`}>
      <div role="status">{activeRole === 'status' && content}</div>
      <div role="alert">{activeRole === 'alert' && content}</div>
      {isVisible && (
        <button type="button" className={classes.closeButton} aria-label="Close message" onClick={handleCloseClick}>×</button>
      )}
    </div>
  );

  // The move to the slot happens as soon as the page mounts, before there can be a message
  return slot ? createPortal(alert, slot) : alert;
};
