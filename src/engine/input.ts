import { ControlSettings, InputAxes } from '../types/game';

/**
 * Unified 3-Mode Input Manager:
 * 1) 'touch'      -> Touch Only: Left Move stick, action buttons, and full-screen finger-drag look
 * 2) 'motion_pad' -> Keyboard / Pad: WASD + Arrows + Space shoot + Enter jump + full-screen finger-drag look (no mouse/on-screen buttons)
 * 3) 'both'       -> Both Combined: Keyboard + Touch finger-drag + Mouse Pointer Lock look
 */
export class UnifiedInputController {
  private settings: ControlSettings;
  private paused = true;

  public activeInputSource: 'touch' | 'keyboard' = 'touch';

  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchLookX = 0;
  private touchLookY = 0;
  private mouseLookX = 0;
  private mouseLookY = 0;
  private touchSprint = false;

  private lockTarget: HTMLElement | null = null;
  public pointerLocked = false;

  public gyroSupported = false;
  public gyroActive = false;
  private lastAlpha: number | null = null;
  private lastBeta: number | null = null;
  private gyroDeltaYaw = 0;
  private gyroDeltaPitch = 0;

  private keys = new Set<string>();

  public gamepadConnected = false;
  private prevGamepadButtons: boolean[] = [];

  public onFire?: () => void;
  public onJump?: () => void;
  public onScopeToggle?: () => void;
  public onCrouchToggle?: () => void;
  public onCall?: () => void;
  public onCycleCall?: () => void;
  public onReload?: () => void;
  public onReloadOrHarvest?: () => void;
  public onDropOrUnload?: () => void;
  public onCanoeAction?: () => void;
  public onHotbarSelect?: (slotIndex: number) => void;

  constructor(initialSettings: ControlSettings) {
    this.settings = { ...initialSettings };
    this.activeInputSource = initialSettings.scheme === 'motion_pad' ? 'keyboard' : 'touch';
    this.gyroSupported = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
    this.bindListeners();
  }

  public attachPointerLockElement(el: HTMLElement): void {
    this.lockTarget = el;
  }

  public requestPointerLock(): void {
    if (this.paused || this.settings.scheme !== 'both' || !this.lockTarget) return;
    if (document.pointerLockElement === this.lockTarget) return;
    try {
      const res = this.lockTarget.requestPointerLock?.() as unknown;
      if (res && typeof (res as Promise<void>).catch === 'function') {
        (res as Promise<void>).catch(() => {
          // Ignore browser/iframe pointer-lock rejection
        });
      }
    } catch {
      // Ignore if pointer lock is restricted
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
    this.pointerLocked = false;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchLookX = 0;
      this.touchLookY = 0;
      this.mouseLookX = 0;
      this.mouseLookY = 0;
      this.exitPointerLock();
    }
  }

  public updateSettings(next: ControlSettings): void {
    this.settings = { ...next };
    if (next.scheme === 'touch') {
      this.activeInputSource = 'touch';
      this.keys.clear();
      this.exitPointerLock();
    } else if (next.scheme === 'motion_pad') {
      this.activeInputSource = 'keyboard';
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.exitPointerLock();
    }
  }

  public setTouchMove(x: number, y: number): void {
    if (this.settings.scheme === 'motion_pad') return;
    this.activeInputSource = 'touch';
    this.touchMoveX = x;
    this.touchMoveY = y;
  }

  /** Finger-drag look works in Touch Only, Keyboard, AND Both modes */
  public addTouchLookDelta(dx: number, dy: number, switchSource = true): void {
    if (this.paused) return;
    if (switchSource && this.settings.scheme === 'both') {
      this.activeInputSource = 'touch';
    }
    this.touchLookX += dx;
    this.touchLookY += dy;
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public isSprinting(): boolean {
    return this.touchSprint || this.keys.has('ControlLeft') || this.keys.has('ControlRight');
  }

  public markKeyboardActive(): void {
    if (this.settings.scheme === 'touch') return;
    this.activeInputSource = 'keyboard';
  }

  public recenterGyro(): void {
    this.lastAlpha = null;
    this.lastBeta = null;
    this.gyroDeltaYaw = 0;
    this.gyroDeltaPitch = 0;
  }

  public async requestGyroPermission(): Promise<boolean> {
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (DevOrient && typeof DevOrient.requestPermission === 'function') {
      try {
        const res = await DevOrient.requestPermission();
        this.gyroActive = res === 'granted';
        return this.gyroActive;
      } catch {
        return false;
      }
    }
    this.gyroActive = this.gyroSupported;
    return this.gyroActive;
  }

  private handleOrientation = (e: DeviceOrientationEvent) => {
    if (this.settings.scheme === 'touch' || this.paused) return;
    if (e.alpha === null || e.beta === null) return;
    this.gyroActive = true;

    if (this.lastAlpha === null || this.lastBeta === null) {
      this.lastAlpha = e.alpha;
      this.lastBeta = e.beta;
      return;
    }

    let dAlpha = e.alpha - this.lastAlpha;
    if (dAlpha > 180) dAlpha -= 360;
    if (dAlpha < -180) dAlpha += 360;

    const dBeta = e.beta - this.lastBeta;
    this.lastAlpha = e.alpha;
    this.lastBeta = e.beta;

    if (Math.abs(dAlpha) < 18 && Math.abs(dBeta) < 18) {
      this.gyroDeltaYaw += dAlpha * 0.015;
      this.gyroDeltaPitch += dBeta * 0.015;
    }
  };

  private handlePointerLockChange = () => {
    this.pointerLocked = Boolean(
      this.lockTarget && document.pointerLockElement === this.lockTarget
    );
    if (this.pointerLocked && this.settings.scheme === 'both') {
      this.activeInputSource = 'keyboard';
    }
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (this.paused || this.settings.scheme !== 'both' || !this.pointerLocked) return;
    this.mouseLookX += e.movementX || 0;
    this.mouseLookY += e.movementY || 0;
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (this.paused || this.settings.scheme !== 'both') return;
    if (!this.pointerLocked) return;
    if (e.button === 0) {
      e.preventDefault();
      this.onFire?.();
    } else if (e.button === 2) {
      e.preventDefault();
      this.onScopeToggle?.();
    }
  };

  private handleContextMenu = (e: MouseEvent) => {
    if (this.pointerLocked && this.settings.scheme === 'both') {
      e.preventDefault();
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.settings.scheme === 'touch' || this.paused) return;

    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    // Track bare ControlLeft/Right for sprint, but never hijack Mac Cmd+ or Windows Ctrl+/Alt+ combos
    const isModifierHold = e.code === 'ControlLeft' || e.code === 'ControlRight';
    if (!isModifierHold && (e.metaKey || e.ctrlKey || e.altKey)) {
      return;
    }

    const gameCodes = [
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Enter',
      'Space',
      'KeyE',
      'KeyC',
      'KeyQ',
      'KeyZ',
      'KeyR',
      'KeyF',
      'KeyG',
      'KeyV',
      'ShiftLeft',
      'ShiftRight',
      'ControlLeft',
      'ControlRight',
      'Digit1',
      'Digit2',
      'Digit3',
      'Digit4',
      'Digit5',
      'Digit6',
    ];

    if (gameCodes.includes(e.code)) {
      e.preventDefault();
      e.stopPropagation();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      this.activeInputSource = 'keyboard';
    }

    if (!this.keys.has(e.code)) {
      this.keys.add(e.code);
      if (e.code === 'Space') this.onFire?.();
      if (e.code === 'Enter') this.onJump?.();
      if (e.code === 'KeyE') this.onScopeToggle?.();
      // Shift (and C) switches between Stand -> Crouch -> Prone
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') {
        this.onCrouchToggle?.();
      }
      if (e.code === 'KeyQ') this.onCall?.();
      if (e.code === 'KeyZ') this.onCycleCall?.();
      if (e.code === 'KeyR') this.onReload?.();
      if (e.code === 'KeyF') this.onReloadOrHarvest?.();
      if (e.code === 'KeyG') this.onDropOrUnload?.();
      if (e.code === 'KeyV') this.onCanoeAction?.();
      if (e.code.startsWith('Digit')) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        if (idx >= 0 && idx < 6) this.onHotbarSelect?.(idx);
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleTouchStartGlobal = (e: TouchEvent) => {
    if (this.paused) return;
    if (this.settings.scheme === 'both') {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('header')) {
        this.activeInputSource = 'touch';
      }
    }
  };

  private handleGamepadConnected = () => {
    this.gamepadConnected = true;
  };

  private handleGamepadDisconnected = () => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    this.gamepadConnected = Array.from(pads).some((p) => p !== null);
  };

  private handleWindowBlur = () => {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchLookX = 0;
    this.touchLookY = 0;
    this.mouseLookX = 0;
    this.mouseLookY = 0;
  };

  private bindListeners(): void {
    if (typeof window === 'undefined') return;
    window.addEventListener('deviceorientation', this.handleOrientation);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('contextmenu', this.handleContextMenu);
    window.addEventListener('keydown', this.handleKeyDown, { capture: true });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('touchstart', this.handleTouchStartGlobal, { passive: true });
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('gamepadconnected', this.handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
  }

  public sample(dt: number, isScoped: boolean, scopeZoom: number): InputAxes {
    const scheme = this.settings.scheme;
    const zoomScale = isScoped
      ? scopeZoom >= 16
        ? 0.13
        : scopeZoom >= 12
          ? 0.17
          : scopeZoom >= 8
            ? 0.24
            : scopeZoom >= 4
              ? 0.44
              : scopeZoom >= 2
                ? 0.68
                : 0.85
      : 1.0;
    const aimSens = this.settings.aimSensitivity * zoomScale;
    const gyroSens = this.settings.gyroSensitivity * zoomScale;
    const ySign = this.settings.invertY ? -1 : 1;

    let moveX = 0;
    let moveY = 0;
    let lookX = 0;
    let lookY = 0;

    if (scheme === 'touch' || scheme === 'both') {
      moveX += this.touchMoveX;
      moveY += this.touchMoveY;
    }

    // Finger-drag look works in Touch Only, Keyboard, AND Both
    const rawTouchMag = Math.hypot(this.touchLookX, this.touchLookY);
    const flickBoost = rawTouchMag > 5 ? 1 + Math.min(0.65, (rawTouchMag - 5) * 0.018) : 1.0;
    const touchZoomFloor = isScoped ? Math.max(zoomScale, scopeZoom >= 12 ? 0.24 : 0.34) : 1.0;
    const touchBase = Math.min(4.0, Math.max(0.5, this.settings.touchSensitivity ?? 1.8));
    const touchSens = touchBase * touchZoomFloor * flickBoost;
    lookX += this.touchLookX * 0.0068 * touchSens;
    lookY += this.touchLookY * 0.0068 * touchSens * ySign;
    this.touchLookX = 0;
    this.touchLookY = 0;

    // Mouse Pointer Lock look in Both mode
    if (scheme === 'both') {
      lookX += this.mouseLookX * 0.0026 * aimSens;
      lookY += this.mouseLookY * 0.0026 * aimSens * ySign;
    }
    this.mouseLookX = 0;
    this.mouseLookY = 0;

    if (scheme === 'motion_pad' || scheme === 'both') {
      lookX += this.gyroDeltaYaw * gyroSens;
      lookY += this.gyroDeltaPitch * gyroSens * ySign;

      if (this.keys.has('KeyA')) moveX -= 1;
      if (this.keys.has('KeyD')) moveX += 1;
      if (this.keys.has('KeyW')) moveY += 1;
      if (this.keys.has('KeyS')) moveY -= 1;

      if (this.keys.has('ArrowLeft')) lookX -= dt * 1.55 * aimSens;
      if (this.keys.has('ArrowRight')) lookX += dt * 1.55 * aimSens;
      if (this.keys.has('ArrowUp')) lookY -= dt * 1.2 * aimSens * ySign;
      if (this.keys.has('ArrowDown')) lookY += dt * 1.2 * aimSens * ySign;

      if (navigator.getGamepads) {
        const pads = navigator.getGamepads();
        const pad = Array.from(pads).find((p) => p && p.connected);
        if (pad) {
          this.gamepadConnected = true;
          const dead = (v: number) => (Math.abs(v) < 0.14 ? 0 : v);
          const lx = dead(pad.axes[0] ?? 0);
          const ly = dead(pad.axes[1] ?? 0);
          const rx = dead(pad.axes[2] ?? 0);
          const ry = dead(pad.axes[3] ?? 0);
          if (lx !== 0 || ly !== 0 || rx !== 0 || ry !== 0) {
            this.activeInputSource = 'keyboard';
          }
          moveX += lx;
          moveY -= ly;
          lookX += rx * dt * 1.9 * aimSens;
          lookY += ry * dt * 1.5 * aimSens * ySign;

          const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
          const edge = (idx: number) => pressed(idx) && !this.prevGamepadButtons[idx];

          if (edge(7)) {
            this.activeInputSource = 'keyboard';
            this.onFire?.();
          }
          if (edge(0)) {
            this.activeInputSource = 'keyboard';
            this.onJump?.();
          }
          if (edge(6)) this.onScopeToggle?.();
          if (edge(1)) this.onCrouchToggle?.();
          if (edge(3)) this.onCall?.();
          if (edge(4)) this.onCycleCall?.();
          if (edge(2)) this.onReloadOrHarvest?.();

          this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
        }
      }
    }

    this.gyroDeltaYaw = 0;
    this.gyroDeltaPitch = 0;

    const moveMag = Math.hypot(moveX, moveY);
    if (moveMag > 1) {
      moveX /= moveMag;
      moveY /= moveMag;
    }

    return { moveX, moveY, lookX, lookY };
  }

  public dispose(): void {
    if (typeof window === 'undefined') return;
    this.exitPointerLock();
    window.removeEventListener('deviceorientation', this.handleOrientation);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('keydown', this.handleKeyDown, { capture: true });
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('touchstart', this.handleTouchStartGlobal);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('gamepadconnected', this.handleGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
  }
}
