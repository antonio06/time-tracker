import * as React from 'react';

export const useHideMessage = () => {
  const [message, setMessage] = React.useState<string>('');
  const [isSuccess, setIsSuccess] = React.useState<boolean>(true);
  const [isVisible, setIsVisible] = React.useState<boolean>(false);
  const [alertId, setAlertId] = React.useState<number>(0);

  // There is no timer on purpose: a message stays until it is closed or replaced, so nobody
  // runs out of time to read it (WCAG 2.2.1)
  const hideAlert = React.useCallback((message: string, isSuccess: boolean, isVisible: boolean) => {
    setMessage(message);
    setIsSuccess(isSuccess);
    setIsVisible(isVisible);
    // Marks this as a new alert even if nothing else changed, so Alert can announce it again
    setAlertId((previousId) => previousId + 1);
  }, []);

  const closeAlert = React.useCallback(() => setIsVisible(false), []);

  return { message, isSuccess, isVisible, alertId, hideAlert, closeAlert };
};
