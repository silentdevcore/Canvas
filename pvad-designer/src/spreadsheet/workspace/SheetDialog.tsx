import React, { useRef } from 'react';
import { useDialogFocus } from '@/components/Templates/useDialogFocus';

interface Props {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  actions: React.ReactNode;
  role?: 'dialog' | 'alertdialog';
  onSubmit?: () => void;
}

/** Small modal used for renaming, deleting and other sheet questions instead of browser prompts. */
const SheetDialog: React.FC<Props> = ({ title, onClose, children, actions, role = 'dialog', onSubmit }) => {
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, onClose);
  return (
    <div className="sx-dialog-root">
      <div className="sx-dialog-backdrop" onClick={onClose} aria-hidden="true" />
      <div ref={ref} className="sx-dialog" role={role} aria-modal="true" aria-label={title} tabIndex={-1}>
        <form onSubmit={event => { event.preventDefault(); onSubmit?.(); }}>
          <h2>{title}</h2>
          {children}
          <div className="sx-dialog-actions">{actions}</div>
        </form>
      </div>
    </div>
  );
};

export default SheetDialog;
