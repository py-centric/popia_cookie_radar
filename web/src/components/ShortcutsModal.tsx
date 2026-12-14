import React, { useEffect, useRef } from "react";
import { KEYBOARD_SHORTCUTS } from "../data/presets";

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="enterprise-dialog"
      aria-labelledby="shortcuts-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-header">
        <div>
          <h2 id="shortcuts-dialog-title" className="dialog-title">
            Keyboard Shortcuts
          </h2>
          <p className="dialog-subtitle">
            Rapid navigation for Information Officers and privacy auditors.
          </p>
        </div>
        <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close shortcuts">
          Esc
        </button>
      </div>

      <div className="shortcuts-list">
        {KEYBOARD_SHORTCUTS.map((item) => (
          <div key={item.key} className="shortcut-row">
            <span className="shortcut-desc">{item.description}</span>
            <kbd className="shortcut-key">{item.key}</kbd>
          </div>
        ))}
      </div>

      <div className="dialog-footer">
        <button type="button" className="btn-primary" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}
