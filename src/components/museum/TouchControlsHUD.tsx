'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { Dictionary } from '@/i18n/types';
import type { InteractableTarget } from '@/engine/types';
import { useMuseum } from '@/store/MuseumContext';
import { M3Button } from '@/components/m3/M3Button';
import { M3Icon } from '@/components/m3/M3Icon';

interface TouchControlsHUDProps {
  dict: Dictionary;
  nearestTarget: InteractableTarget | null;
  tourActive: boolean;
  onMoveVector: (x: number, z: number) => void;
  onSprintChange: (sprint: boolean) => void;
  onInteract: () => void;
  onJumpWave: () => void;
  onToggleTour: () => void;
  onResetCamera: () => void;
}

/**
 * Ergonomic Material 3 Mobile & Tablet Control HUD:
 * - Explicit dir="ltr" wrapper (respecting optional swapTouchControls) so joystick
 *   and action cluster stay ergonomically positioned even in Arabic RTL.
 * - Multi-touch PointerEvent tracking via pointerId.
 * - Toggleable between Virtual Thumb Joystick and 48dp+ D-Pad buttons.
 */
export function TouchControlsHUD({
  dict,
  nearestTarget,
  tourActive,
  onMoveVector,
  onSprintChange,
  onInteract,
  onJumpWave,
  onToggleTour,
  onResetCamera,
}: TouchControlsHUDProps) {
  const { dpadMode, setDpadMode, swapTouchControls } = useMuseum();
  const [sprintOn, setSprintOn] = useState(false);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const padRef = useRef<HTMLDivElement>(null);
  const activePointerId = useRef<number | null>(null);

  const maxRadius = 40;

  const updateStickFromPointer = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    onMoveVector(dx / maxRadius, dy / maxRadius);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMoveVector(0, 0);
  };

  useEffect(() => {
    return () => {
      onMoveVector(0, 0);
      onSprintChange(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleSprint = () => {
    const next = !sprintOn;
    setSprintOn(next);
    onSprintChange(next);
  };

  const interactLabel = nearestTarget
    ? nearestTarget.kind === 'door'
      ? nearestTarget.isOpen
        ? dict.ui.doorCloseAction
        : dict.ui.doorOpenAction
      : nearestTarget.kind === 'portal'
        ? dict.hud.openPortal
        : nearestTarget.kind === 'ephemeral-kiosk'
          ? dict.hud.openEphemeral
          : nearestTarget.kind === 'command-chair'
            ? dict.commandCenter.sitDownHint
            : nearestTarget.kind === 'monolith-oracle'
              ? dict.hud.oracle
              : dict.hud.inspectExhibit
    : dict.hud.interact;

  const MovementCluster = (
    <div className="pointer-events-auto flex flex-col items-center gap-2">
      {!dpadMode ? (
        <div
          ref={padRef}
          role="application"
          aria-label={dict.controls.joystickLabel}
          onPointerDown={(e) => {
            if (activePointerId.current !== null) return;
            activePointerId.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateStickFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointerId.current !== e.pointerId) return;
            updateStickFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (activePointerId.current !== e.pointerId) return;
            resetStick();
          }}
          onPointerCancel={resetStick}
          className="relative w-[124px] h-[124px] [@media(max-height:500px)]:w-[94px] [@media(max-height:500px)]:h-[94px] rounded-full m3-surface-glass flex items-center justify-center select-none"
          style={{ touchAction: 'none' }}
        >
          <div
            className="w-12 h-12 [@media(max-height:500px)]:w-10 [@media(max-height:500px)]:h-10 rounded-full flex items-center justify-center shadow-lg transition-transform duration-75"
            style={{
              backgroundColor: 'var(--md-sys-color-primary-container)',
              color: 'var(--md-sys-color-on-primary-container)',
              border: '2px solid var(--md-sys-color-primary)',
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          >
            <M3Icon name="gamepad" size={22} />
          </div>
        </div>
      ) : (
        <div
          role="group"
          aria-label={dict.controls.dpadLabel}
          className="grid grid-cols-3 gap-1.5 p-2 rounded-3xl m3-surface-glass"
          style={{ touchAction: 'none' }}
        >
          <div />
          <button
            type="button"
            aria-label={dict.controls.up}
            onPointerDown={() => onMoveVector(0, -1)}
            onPointerUp={() => onMoveVector(0, 0)}
            onPointerCancel={() => onMoveVector(0, 0)}
            onPointerLeave={() => onMoveVector(0, 0)}
            className="m3-btn m3-btn--tonal !min-w-[48px] !min-h-[48px] !p-0 rounded-2xl"
          >
            <M3Icon name="arrow_up" size={24} />
          </button>
          <div />

          <button
            type="button"
            aria-label={dict.controls.left}
            onPointerDown={() => onMoveVector(-1, 0)}
            onPointerUp={() => onMoveVector(0, 0)}
            onPointerCancel={() => onMoveVector(0, 0)}
            onPointerLeave={() => onMoveVector(0, 0)}
            className="m3-btn m3-btn--tonal !min-w-[48px] !min-h-[48px] !p-0 rounded-2xl"
          >
            <M3Icon name="arrow_left" size={24} />
          </button>
          <button
            type="button"
            aria-label={dict.controls.down}
            onPointerDown={() => onMoveVector(0, 1)}
            onPointerUp={() => onMoveVector(0, 0)}
            onPointerCancel={() => onMoveVector(0, 0)}
            onPointerLeave={() => onMoveVector(0, 0)}
            className="m3-btn m3-btn--tonal !min-w-[48px] !min-h-[48px] !p-0 rounded-2xl"
          >
            <M3Icon name="arrow_down" size={24} />
          </button>
          <button
            type="button"
            aria-label={dict.controls.right}
            onPointerDown={() => onMoveVector(1, 0)}
            onPointerUp={() => onMoveVector(0, 0)}
            onPointerCancel={() => onMoveVector(0, 0)}
            onPointerLeave={() => onMoveVector(0, 0)}
            className="m3-btn m3-btn--tonal !min-w-[48px] !min-h-[48px] !p-0 rounded-2xl"
          >
            <M3Icon name="arrow_right" size={24} />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setDpadMode(!dpadMode)}
        className="m3-chip m3-label-medium !min-h-[34px] backdrop-blur-md"
      >
        {dpadMode ? dict.controls.toggleJoystick : dict.controls.toggleDpad}
      </button>
    </div>
  );

  const ActionCluster = (
    <div className="pointer-events-auto flex flex-col items-end gap-2.5">
      <div className="flex items-center gap-2">
        <M3Button
          variant="elevated"
          icon="jump"
          aria-label={dict.hud.jumpWave}
          onClick={onJumpWave}
          className="!min-w-[48px] !min-h-[48px] !p-0 rounded-2xl"
        />
        <M3Button
          variant="elevated"
          icon="center_focus"
          aria-label={dict.controls.resetCamera}
          onClick={onResetCamera}
          className="!min-w-[48px] !min-h-[48px] !p-0 rounded-2xl"
        />
        <M3Button
          variant={tourActive ? 'tertiary' : 'elevated'}
          icon={tourActive ? 'pause' : 'play'}
          aria-label={tourActive ? dict.hud.stopTour : dict.hud.guidedTour}
          onClick={onToggleTour}
          className="!min-w-[48px] !min-h-[48px] !p-0 rounded-2xl"
        />
        <M3Button
          variant={sprintOn ? 'filled' : 'elevated'}
          icon="bolt"
          aria-pressed={sprintOn}
          aria-label={dict.controls.sprint}
          onClick={handleToggleSprint}
          className="!min-w-[48px] !min-h-[48px] !p-0 rounded-2xl"
        />
      </div>

      <M3Button
        variant={nearestTarget ? 'extended-fab' : 'fab'}
        icon="eye"
        disabled={!nearestTarget}
        onClick={onInteract}
        aria-label={interactLabel}
        className={nearestTarget ? 'm3-ambient-pulse' : ''}
      >
        {nearestTarget ? <span className="max-w-[140px] truncate">{interactLabel}</span> : null}
      </M3Button>
    </div>
  );

  return (
    <div
      dir="ltr"
      className="pointer-events-none fixed inset-x-0 bottom-3.5 sm:bottom-4 [@media(max-height:500px)]:bottom-2.5 sm:ps-[calc(var(--rail-w,0px)+14px)] z-30 flex items-end justify-between px-3 sm:px-5 lg:hidden"
    >
      {swapTouchControls ? (
        <>
          {ActionCluster}
          {MovementCluster}
        </>
      ) : (
        <>
          {MovementCluster}
          {ActionCluster}
        </>
      )}
    </div>
  );
}
