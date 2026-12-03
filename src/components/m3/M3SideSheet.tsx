'use client';

import React, { useEffect, useId, useRef } from 'react';
import { M3Button } from './M3Button';

interface M3SideSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  children: React.ReactNode;
}

/**
 * Responsive Material 3 Sheet:
 * - Side sheet (inline-end) on Tablet/Desktop (>=600px)
 * - Bottom sheet on Mobile (<600px)
 * Uses native <dialog> showModal() for clean focus containment and Esc dismissal.
 */
export function M3SideSheet({
  open,
  onClose,
  title,
  closeLabel,
  children,
}: M3SideSheetProps) {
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
    const onDialogClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', onDialogClose);

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };
    if (!supportsClosedBy) {
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
    }
    return () => {
      dialog.removeEventListener('close', onDialogClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      }
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m3-dialog max-sm:!m-0 max-sm:!mt-auto max-sm:!max-w-full max-sm:!rounded-b-none max-sm:!rounded-t-[28px] sm:!me-4 sm:!my-auto sm:!max-w-[460px]"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div
        className="flex items-center justify-between gap-3 px-5 py-4"
        style={{ borderBottom: '1px solid var(--md-sys-color-outline-variant)' }}
      >
        <h1 id={titleId} className="m3-title-large m-0">
          {title}
        </h1>
        <M3Button
          variant="icon"
          icon="close"
          aria-label={closeLabel}
          onClick={() => dialogRef.current?.close()}
        />
      </div>
      <div className="overflow-y-auto px-5 py-4">{children}</div>
    </dialog>
  );
}
