import React from 'react';
import { Link } from 'react-router-dom';
import { Alert, useHideMessage } from '@/common/components/alert';
import { LoadStatusLine } from '@/common/components/load-status';
import { useUserContext } from '@/common/context';
import { switchRoutes } from '@/core/router';
import { ChangePasswordForm } from './components';
import * as vm from './change-password.vm';
import * as api from './api';
import { mapPasswordFormToModel } from './change-password.mapper';
import { validatePasswordForm } from './change-password.validations';
import classes from './change-password.module.css';

export const ChangePasswordPage: React.FC = () => {
  const [form, setForm] = React.useState<vm.PasswordFormVm>(vm.emptyPasswordForm);
  const [isSaving, setIsSaving] = React.useState(false);
  const { message, isSuccess, isVisible, alertId, hideAlert, closeAlert } = useHideMessage();
  const { user } = useUserContext();
  const statusId = React.useId();

  const handleFormChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setForm((previousForm) => ({ ...previousForm, [name]: value }));
  };

  const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    // The unavailable button can still be clicked, and Enter submits too
    if (isSaving) {
      return;
    }

    const errors = validatePasswordForm(form);
    if (errors) {
      hideAlert(errors, false, true);
      return;
    }

    // The message on screen is about the previous attempt
    closeAlert();
    setIsSaving(true);
    api.changePassword(user.id, mapPasswordFormToModel(form)).then((isChanged) => {
      setIsSaving(false);
      if (isChanged) {
        setForm(vm.emptyPasswordForm);
        hideAlert('Password changed successfully', true, true);
      } else {
        hideAlert('Failed to change password', false, true);
      }
    }).catch((error) => {
      // What was typed stays, so it can be corrected
      setIsSaving(false);
      hideAlert(`Failed to change password: ${error.message}`, false, true);
    });
  };

  return (
    <div className={classes.container}>
      <h1 className={classes.title}>Change Password</h1>
      <LoadStatusLine id={statusId} status={isSaving ? 'saving' : 'ready'} message={isSaving ? 'Changing password…' : ''} />
      <ChangePasswordForm userName={user.name} form={form} isSaving={isSaving} statusId={statusId} onFormChange={handleFormChange} onSubmit={handleSubmit} />
      <Link to={switchRoutes.timeTracker} className={classes.backLink}>Back to Monthly Timesheet</Link>

      <Alert message={message} isSuccess={isSuccess} isVisible={isVisible} alertId={alertId} onClose={closeAlert} />
    </div>
  );
};
