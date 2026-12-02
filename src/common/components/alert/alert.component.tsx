import React from 'react';
import { getAlertRole } from './alert.business';
import classes from './alert.module.css';

interface Props {
  message: string;
  isSuccess: boolean;
  isVisible: boolean;
  // Changes on every new alert, also when the message is the same as the previous one
  alertId: number;
}

// Screen readers only announce reliably the changes of a live region that was already in the
// DOM, so both regions stay mounted and only their content changes. Neither has styles: empty,
// they take no space
export const Alert: React.FC<Props> = ({ message, isSuccess, isVisible, alertId }) => {
  const activeRole = isVisible ? getAlertRole(isSuccess) : null;

  // The key replaces the paragraph on every new alert: without it a repeated message
  // would not change the DOM, and would not be announced again
  const content = (
    <div className={classes.errorContent}>
      <p key={alertId} className={`${classes.message} ${isSuccess ? classes.success : classes.error}`}>{message}</p>
    </div>
  );

  return (
    <>
      <div role="status">{activeRole === 'status' && content}</div>
      <div role="alert">{activeRole === 'alert' && content}</div>
    </>
  );
};
