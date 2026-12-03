'use client';

import React, { useEffect, useId, useRef } from 'react';
import { M3Button } from './M3Button';

interface M3DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  children: React.ReactNode;
}

/**
 * Native HTML5 <dialog> modal adhering to Modern Web Guidance:
 * - Opened via showModal() (no redundant role="dialog" or aria-modal)
 * - No manual focus trap (browser native inert + focus handling)
 * - Resets dialog.returnValue on close
 * - Progressive enhancement light-dismiss fallback when closedby is unsupported
 */
export function M3Dialog({
  open,
  onClose,
  title,
  closeLabel,
  children,
}: M3DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    let pointerDownOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
    const handlePointerDown = (e: PointerEvent) => {
      pointerDownOutside = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pointerDownOutside && isOutside(e)) {
        dialog.close();
      }
      pointerDownOutside = false;
    };

    if (!supportsClosedBy) {
      dialog.addEventListener('pointerdown', handlePointerDown);
      dialog.addEventListener('pointerup', handlePointerUp);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener('pointerdown', handlePointerDown);
        dialog.removeEventListener('pointerup', handlePointerUp);
      }
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m3-dialog"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div
        className="flex items-center justify-between gap-3 px-6 py-4"
        style={{ borderBottom: '1px solid var(--md-sys-color-outline-variant)' }}
      >
        <h1 id={titleId} className="m3-headline-medium m-0">
          {title}
        </h1>
        <M3Button
          variant="icon"
          icon="close"
          aria-label={closeLabel}
          onClick={() => dialogRef.current?.close()}
        />
      </div>
      <div className="overflow-y-auto px-6 py-5">{children}</div>
    </dialog>
  );
}
