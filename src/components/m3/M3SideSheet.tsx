'use client';

import React, { useId, useRef } from 'react';
import { M3Button } from './M3Button';
import { useNativeDialog } from './useNativeDialog';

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
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useNativeDialog(dialogRef, open, onClose, bodyRef);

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
        <h2 id={titleId} className="m3-title-large m-0">
          {title}
        </h2>
        <M3Button
          variant="icon"
          icon="close"
          aria-label={closeLabel}
          onClick={() => dialogRef.current?.close()}
        />
      </div>
      <div ref={bodyRef} className="overflow-y-auto px-5 py-4">{children}</div>
    </dialog>
  );
}
