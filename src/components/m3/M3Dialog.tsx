'use client';

import React, { useId, useRef } from 'react';
import { M3Button } from './M3Button';
import { useNativeDialog } from './useNativeDialog';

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
 */
export function M3Dialog({
  open,
  onClose,
  title,
  closeLabel,
  children,
}: M3DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useNativeDialog(dialogRef, open, onClose, bodyRef);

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
        <h2 id={titleId} className="m3-headline-medium m-0">
          {title}
        </h2>
        <M3Button
          variant="icon"
          icon="close"
          aria-label={closeLabel}
          onClick={() => dialogRef.current?.close()}
        />
      </div>
      <div ref={bodyRef} className="overflow-y-auto px-6 py-5">{children}</div>
    </dialog>
  );
}
