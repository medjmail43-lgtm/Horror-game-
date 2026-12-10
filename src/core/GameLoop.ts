import * as THREE from 'three';

export class GameLoop {
  private clock = new THREE.Clock();
  private running = false;
  private paused = false;
  private frameId = 0;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private onTick: (delta: number, elapsed: number) => void;

  constructor(
    renderer: THREE.WebGLRenderer,
    isSoftwareGl: boolean,
    onTick: (delta: number, elapsed: number) => void
  ) {
    this.renderer = renderer;
    this.isSoftwareGl = isSoftwareGl;
    this.onTick = onTick;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    this.clock.getDelta();
    this.scheduleNext();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused) {
      this.clock.getDelta();
    }
  }

  private scheduleNext(): void {
    if (!this.running) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.running) return;
        this.step();
      });
    } else {
      this.frameId = requestAnimationFrame(() => {
        if (!this.running) return;
        this.step();
      });
    }
  }

  private step(): void {
    const rawDelta = this.clock.getDelta();
    const delta = this.paused ? 0 : Math.min(rawDelta, 0.05);
    this.onTick(delta, this.clock.elapsedTime);
    this.scheduleNext();
  }

  private afterDraw(cb: () => void): void {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (!this.running) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            this.frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            this.frameId = window.setTimeout(cb, 80);
          }
        };
        this.frameId = window.setTimeout(poll, 5);
        return;
      }
    } catch {
      // Fallback
    }
    this.frameId = window.setTimeout(cb, 80);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  }
}
