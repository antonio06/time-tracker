import React from 'react';
import { LoadStatusLine } from '@/common/components/load-status';
import { getDefaultUser, useUserContext } from '@/common/context';
import { createLatestRequestTracker } from '@/common/helpers';
import * as api from './api';
import { getSessionStatusMessage, type SessionStatus } from './session.business';
import { mapUserModelToUserVm } from './session.mapper';

// Shown by a private route while it is not known whether there is a session, which is after a load of the
// page. The answer goes to the user context, and the route then shows the page or goes to the login
export const SessionGate: React.FC = () => {
  const [status, setStatus] = React.useState<SessionStatus>('loading');
  const [requests] = React.useState(createLatestRequestTracker);
  const { setUser } = useUserContext();

  const checkSession = React.useCallback(() => {
    const isLatestRequest = requests.start();
    api.getMe().then((user) => {
      if (isLatestRequest()) {
        setUser(user ? mapUserModelToUserVm(user) : getDefaultUser());
      }
    }).catch(() => {
      if (isLatestRequest()) {
        setStatus('error');
      }
    });
  }, [requests, setUser]);

  // Invalidated on unmount: an answer that arrives after leaving for the login must not replace who logged in there
  React.useEffect(() => {
    checkSession();
    return () => requests.invalidate();
  }, [checkSession, requests]);

  const retry = () => {
    setStatus('loading');
    checkSession();
  };

  return (
    <main>
      <LoadStatusLine status={status} message={getSessionStatusMessage(status)} onRetry={retry} />
    </main>
  );
};
