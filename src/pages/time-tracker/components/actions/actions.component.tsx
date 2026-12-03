import React from 'react';
import classes from './actions.module.css';

interface Props {
  onAddTask: (taskName: string) => void;
  onGenerateExcelFile: () => void;
  onSaveDashboard: () => void;
  isDisabled: boolean;
  // Id of the element that explains why the actions are not available
  statusId: string;
}

export const ActionsComponent: React.FC<Props> = ({ onAddTask, onGenerateExcelFile, onSaveDashboard, isDisabled, statusId }) => {
  const [taskName, setTaskName] = React.useState('');

  const onAddTaskClick = () => {
    onAddTask(taskName);
    setTaskName('');
  }

  // aria-disabled instead of disabled: the buttons keep the focus (e.g. Save, once pressed) and can
  // still be reached to know why they are not available. The page ignores their clicks meanwhile
  const unavailableProps = isDisabled ? { 'aria-disabled': true, 'aria-describedby': statusId } : {};

  return (
    <div className={classes.actions}>
      <button className={classes.saveDashboardButton} onClick={onSaveDashboard} {...unavailableProps}>Save</button>
      <button className={classes.addTaskButton} onClick={onAddTaskClick} {...unavailableProps}>Add Task</button>
      <button className={classes.generateExcelButton} onClick={onGenerateExcelFile} {...unavailableProps}>Generate excel</button>
    </div>
  )
}
