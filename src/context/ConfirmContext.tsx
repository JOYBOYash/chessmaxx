import React, { createContext, useCallback, useContext, useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  variant?: 'green' | 'red';
}

interface ActiveConfirm extends ConfirmOptions {
  onConfirm: () => void;
}

interface ConfirmContextValue {
  requestConfirm: (options: ConfirmOptions, onConfirm: () => void) => void;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

/**
 * Centralized confirmation system for all definitive actions across Chess Maxx
 * (Resign, New Game, Clear Logs, Reset Effect, etc.). Ensures consistent UX and
 * prevents accidental destructive clicks without duplicating dialog state.
 */
export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [active, setActive] = useState<ActiveConfirm | null>(null);

  const requestConfirm = useCallback((options: ConfirmOptions, onConfirm: () => void) => {
    setActive({ ...options, onConfirm });
  }, []);

  const handleCancel = useCallback(() => {
    setActive(null);
  }, []);

  const handleConfirm = useCallback(() => {
    const action = active?.onConfirm;
    setActive(null);
    action?.();
  }, [active]);

  return (
    <ConfirmContext.Provider value={{ requestConfirm }}>
      {children}
      <ConfirmDialog
        open={active !== null}
        title={active?.title ?? ''}
        message={active?.message ?? ''}
        confirmLabel={active?.confirmLabel ?? 'Confirm'}
        confirmVariant={active?.variant ?? 'green'}
        onCancel={handleCancel}
        onConfirm={handleConfirm}
      />
    </ConfirmContext.Provider>
  );
};

export function useConfirm(): ConfirmContextValue {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm must be used inside ConfirmProvider');
  }
  return ctx;
}
