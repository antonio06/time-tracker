import React from 'react';
import * as vm from '../change-password.vm';
import classes from './change-password-form.module.css';

interface Props {
  userName: string;
  form: vm.PasswordFormVm;
  isSaving: boolean;
  // Id of the message that says why the button is unavailable
  statusId: string;
  onFormChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => void;
}

export const ChangePasswordForm: React.FC<Props> = ({ userName, form, isSaving, statusId, onFormChange, onSubmit }) => {
  return (
    <form className={classes.form} onSubmit={onSubmit}>
      {/* Tells password managers which account the new password belongs to */}
      <input type="text" name="username" autoComplete="username" value={userName} readOnly hidden />
      <label className={classes.field}>
        Current password
        <input
          name="currentPassword"
          className={classes.input}
          type="password"
          autoComplete="current-password"
          value={form.currentPassword}
          readOnly={isSaving}
          onChange={onFormChange}
        />
      </label>
      <label className={classes.field}>
        New password
        <input
          name="newPassword"
          className={classes.input}
          type="password"
          autoComplete="new-password"
          value={form.newPassword}
          readOnly={isSaving}
          onChange={onFormChange}
        />
      </label>
      <label className={classes.field}>
        Repeat new password
        <input
          name="confirmPassword"
          className={classes.input}
          type="password"
          autoComplete="new-password"
          value={form.confirmPassword}
          readOnly={isSaving}
          onChange={onFormChange}
        />
      </label>
      {/* aria-disabled, not disabled, so the button keeps the focus */}
      <button className={classes.submitButton} type="submit" aria-disabled={isSaving || undefined} aria-describedby={isSaving ? statusId : undefined}>
        Change password
      </button>
    </form>
  );
};
