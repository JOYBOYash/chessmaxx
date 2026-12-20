import React from 'react';
import { useConfirm, type ConfirmOptions } from '../context/ConfirmContext';

export interface ActionButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  /**
   * Required confirmation spec for definitive actions (Resign, New Game,
   * Clear Logs, Reset, etc.). Omit for ordinary instant actions.
   */
  confirm?: ConfirmOptions;
  onAction: () => void;
}

/**
 * Standardized button primitive for Chess Maxx.
 * Definitive/destructive actions pass `confirm={...}` and automatically route
 * through the centralized ConfirmProvider before executing `onAction`.
 */
export const ActionButton: React.FC<ActionButtonProps> = ({
  confirm,
  onAction,
  type = 'button',
  ...rest
}) => {
  const { requestConfirm } = useConfirm();

  const handleClick = () => {
    if (confirm) {
      requestConfirm(confirm, onAction);
    } else {
      onAction();
    }
  };

  return <button type={type} {...rest} onClick={handleClick} />;
};
