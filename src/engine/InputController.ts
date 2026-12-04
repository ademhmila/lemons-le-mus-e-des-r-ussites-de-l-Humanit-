import type { InputState } from './types';

export interface InputActionCallbacks {
  onInteract?: () => void;
  onToggleTour?: () => void;
  onToggleMap?: () => void;
  onJumpWave?: () => void;
  onLookDelta?: (dx: number, dy: number) => void;
  onZoomDelta?: (deltaY: number) => void;
  onQuickSlot?: (slot: number) => void;
  onTapCanvas?: (clientX: number, clientY: number) => void;
}

/**
 * Unified input manager for PC (WASD + French AZERTY ZQSD + Arrows + Mouse)
 * and Mobile/Tablet (Virtual Joystick + D-Pad + Touch Drag Orbit).
 */
export class InputController {
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchSprint = false;

  private activePointerId: number | null = null;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerLastX = 0;
  private pointerLastY = 0;
  private pointerDragged = false;

  private canvas: HTMLElement | null = null;
  private callbacks: InputActionCallbacks;

  constructor(callbacks: InputActionCallbacks) {
    this.callbacks = callbacks;
  }

  public attach(canvas: HTMLElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);

    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointercancel', this.handlePointerUp);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
  }

  public detach() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);

    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
      this.canvas.removeEventListener('pointermove', this.handlePointerMove);
      this.canvas.removeEventListener('pointerup', this.handlePointerUp);
      this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
      this.canvas.removeEventListener('wheel', this.handleWheel);
      this.canvas = null;
    }
    this.keys.clear();
  }

  public setTouchMove(x: number, z: number) {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveZ = Math.max(-1, Math.min(1, z));
  }

  public setTouchSprint(sprint: boolean) {
    this.touchSprint = sprint;
  }

  public getState(): InputState {
    let kx = 0;
    let kz = 0;

    // Supports both QWERTY (WASD) and French AZERTY (ZQSD) + Arrow keys
    if (this.keys.has('KeyW') || this.keys.has('KeyZ') || this.keys.has('ArrowUp')) kz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kz += 1;
    if (this.keys.has('KeyA') || this.keys.has('KeyQ') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;

    const moveX = Math.abs(this.touchMoveX) > 0.02 ? this.touchMoveX : kx;
    const moveZ = Math.abs(this.touchMoveZ) > 0.02 ? this.touchMoveZ : kz;

    const len = Math.hypot(moveX, moveZ);
    const normX = len > 1 ? moveX / len : moveX;
    const normZ = len > 1 ? moveZ / len : moveZ;

    const sprint =
      this.touchSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    return { moveX: normX, moveZ: normZ, sprint };
  }

  private isTypingOrModalOpen(): boolean {
    const active = document.activeElement;
    if (
      active &&
      (active.tagName === 'INPUT' ||
        active.tagName === 'TEXTAREA' ||
        active.tagName === 'SELECT' ||
        (active as HTMLElement).isContentEditable)
    ) {
      return true;
    }
    return Boolean(document.querySelector('dialog[open]:modal'));
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.isTypingOrModalOpen()) return;

    this.keys.add(e.code);

    if (
      e.code === 'KeyE' ||
      (e.code === 'Enter' &&
        (document.activeElement === document.body || document.activeElement === this.canvas))
    ) {
      this.callbacks.onInteract?.();
    } else if (e.code === 'KeyG') {
      this.callbacks.onToggleTour?.();
    } else if (e.code === 'KeyM') {
      this.callbacks.onToggleMap?.();
    } else if (e.code === 'Space') {
      e.preventDefault();
      this.callbacks.onJumpWave?.();
    } else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4' || e.code === 'Digit5') {
      this.callbacks.onQuickSlot?.(Number(e.code.replace('Digit', '')));
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.isTypingOrModalOpen()) return;
    e.preventDefault();
    this.callbacks.onZoomDelta?.(e.deltaY);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleWindowBlur = () => {
    this.keys.clear();
    this.activePointerId = null;
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (this.activePointerId !== null) return;
    this.activePointerId = e.pointerId;
    this.pointerStartX = e.clientX;
    this.pointerStartY = e.clientY;
    this.pointerLastX = e.clientX;
    this.pointerLastY = e.clientY;
    this.pointerDragged = false;
    this.canvas?.setPointerCapture(e.pointerId);
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (e.pointerId !== this.activePointerId) return;
    const dx = e.clientX - this.pointerLastX;
    const dy = e.clientY - this.pointerLastY;
    this.pointerLastX = e.clientX;
    this.pointerLastY = e.clientY;

    if (Math.hypot(e.clientX - this.pointerStartX, e.clientY - this.pointerStartY) > 6) {
      this.pointerDragged = true;
    }

    if (this.pointerDragged) {
      this.callbacks.onLookDelta?.(dx, dy);
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (e.pointerId !== this.activePointerId) return;
    try {
      this.canvas?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    if (!this.pointerDragged && e.type === 'pointerup') {
      this.callbacks.onTapCanvas?.(e.clientX, e.clientY);
    }
    this.activePointerId = null;
  };
}
