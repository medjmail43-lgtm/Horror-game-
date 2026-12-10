export interface InputState {
  moveX: number; // -1 left, +1 right
  moveY: number; // +1 forward, -1 backward
  lookDeltaX: number;
  lookDeltaY: number;
  run: boolean;
  crouch: boolean;
}

export class InputManager {
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchRun = false;
  private buttonRun = false;
  private crouchToggle = false;
  private lookX = 0;
  private lookY = 0;
  private pointerLocked = false;

  private onInteractCallback: (() => void) | null = null;
  private onFlashlightCallback: (() => void) | null = null;
  private onReloadBatteryCallback: (() => void) | null = null;
  private onPauseCallback: (() => void) | null = null;
  private onInventoryCallback: (() => void) | null = null;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundPointerLockChange: () => void;

  constructor() {
    this.boundKeyDown = (e) => this.handleKeyDown(e);
    this.boundKeyUp = (e) => this.handleKeyUp(e);
    this.boundMouseMove = (e) => this.handleMouseMove(e);
    this.boundPointerLockChange = () => {
      this.pointerLocked = document.pointerLockElement !== null;
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
  }

  setCallbacks(callbacks: {
    onInteract?: () => void;
    onFlashlight?: () => void;
    onReloadBattery?: () => void;
    onPause?: () => void;
    onInventory?: () => void;
  }): void {
    this.onInteractCallback = callbacks.onInteract ?? null;
    this.onFlashlightCallback = callbacks.onFlashlight ?? null;
    this.onReloadBatteryCallback = callbacks.onReloadBattery ?? null;
    this.onPauseCallback = callbacks.onPause ?? null;
    this.onInventoryCallback = callbacks.onInventory ?? null;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.repeat) return;
    this.keys.add(e.code);
    if (e.code === 'KeyE') this.onInteractCallback?.();
    if (e.code === 'KeyF') this.onFlashlightCallback?.();
    if (e.code === 'KeyR') this.onReloadBatteryCallback?.();
    if (e.code === 'KeyC' || e.code === 'ControlLeft') {
      this.crouchToggle = !this.crouchToggle;
    }
    if (e.code === 'Tab' || e.code === 'KeyI') {
      e.preventDefault();
      this.onInventoryCallback?.();
    }
    if (e.code === 'Escape') {
      this.onPauseCallback?.();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.pointerLocked) return;
    this.lookX += e.movementX * 0.0022;
    this.lookY += e.movementY * 0.0022;
  }

  setTouchMove(x: number, y: number, autoSprint = false): void {
    this.touchMoveX = x;
    this.touchMoveY = y;
    this.touchRun = autoSprint;
  }

  addTouchLook(dx: number, dy: number): void {
    this.lookX += dx;
    this.lookY += dy;
  }

  setButtonRun(active: boolean): void {
    this.buttonRun = active;
  }

  toggleCrouch(): boolean {
    this.crouchToggle = !this.crouchToggle;
    return this.crouchToggle;
  }

  setCrouch(val: boolean): void {
    this.crouchToggle = val;
  }

  isCrouching(): boolean {
    return this.crouchToggle;
  }

  requestDesktopPointerLock(el: HTMLElement): void {
    if (!('ontouchstart' in window) && navigator.maxTouchPoints === 0 && el.requestPointerLock) {
      try {
        el.requestPointerLock();
      } catch {
        // Ignore if disallowed
      }
    }
  }

  exitPointerLock(): void {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
  }

  consumeInput(out: InputState): void {
    let kbX = 0;
    let kbY = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kbY += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kbY -= 1;

    const kbLen = Math.hypot(kbX, kbY);
    if (kbLen > 1) {
      kbX /= kbLen;
      kbY /= kbLen;
    }

    const useTouch = Math.abs(this.touchMoveX) > 0.01 || Math.abs(this.touchMoveY) > 0.01;
    out.moveX = useTouch ? this.touchMoveX : kbX;
    out.moveY = useTouch ? this.touchMoveY : kbY;
    out.run = this.buttonRun || this.touchRun || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    out.crouch = this.crouchToggle;
    out.lookDeltaX = this.lookX;
    out.lookDeltaY = this.lookY;

    this.lookX = 0;
    this.lookY = 0;
  }

  clearHeld(): void {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchRun = false;
    this.buttonRun = false;
    this.lookX = 0;
    this.lookY = 0;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);
  }
}
