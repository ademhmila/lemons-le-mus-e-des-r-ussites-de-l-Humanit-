'use client';

import { useEffect, type RefObject } from 'react';

/**
 * Shared lifecycle hook for native HTML5 <dialog> modals and sheets:
 * - Syncs open prop with showModal()/close()
 * - Resets dialog.returnValue and scrollable body offset
 * - Provides pointer light-dismiss fallback when closedby is unsupported
 */
export function useNativeDialog(
  dialogRef: RefObject<HTMLDialogElement | null>,
  open: boolean,
  onClose: () => void,
  scrollBodyRef?: RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      if (scrollBodyRef?.current) {
        scrollBodyRef.current.scrollTop = 0;
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [dialogRef, open, scrollBodyRef]);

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
  }, [dialogRef, onClose]);
}
