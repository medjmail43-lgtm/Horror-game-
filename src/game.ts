import * as THREE from 'three';
import { GameSettings } from './config';
import { AssetManager } from './core/AssetManager';
import { AudioManager } from './core/AudioManager';
import { EventManager } from './core/EventManager';
import { GameLoop } from './core/GameLoop';
import { InputManager, InputState } from './core/InputManager';
import { Renderer } from './core/Renderer';
import { SaveData, SaveManager } from './core/SaveManager';
import { SceneManager } from './core/SceneManager';
import { Environment } from './environment/Environment';
import { GameState } from './gameplay/GameState';
import { Monster } from './monster/Monster';
import { Player } from './player/Player';
import { PlayerCollision } from './player/PlayerCollision';

export type GameMode = 'menu' | 'playing' | 'paused' | 'gameover' | 'ending';

export interface HudSnapshot {
  chapter: number;
  objectiveText: string;
  battery: number;
  flashlightOn: boolean;
  isRunning: boolean;
  isCrouching: boolean;
  isHiding: boolean;
  interactPrompt: string | null;
  batteryCellsCount: number;
  lowBattery: boolean;
  checkpointLabel: string;
}

export class LastShiftGame {
  readonly events = new EventManager();
  readonly saveManager = new SaveManager();
  readonly input = new InputManager();
  readonly assets = new AssetManager();
  readonly collision = new PlayerCollision();

  settings: GameSettings;
  readonly renderer: Renderer;
  readonly sceneMgr: SceneManager;
  readonly audio: AudioManager;
  readonly env: Environment;
  readonly player: Player;
  readonly monster: Monster;
  readonly state: GameState;
  readonly loop: GameLoop;

  mode: GameMode = 'menu';
  private container: HTMLElement;
  private resizeObserver: ResizeObserver;
  private inputState: InputState = {
    moveX: 0,
    moveY: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
    run: false,
    crouch: false,
  };
  private onHudSync?: (snap: HudSnapshot) => void;
  private lastHud: HudSnapshot | null = null;
  private hudSyncTimer = 0;
  private elapsedClock = 0;

  constructor(container: HTMLElement, onHudSync?: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHudSync = onHudSync;
    this.settings = this.saveManager.loadSettings();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    this.renderer = new Renderer(container, this.settings);
    this.sceneMgr = new SceneManager(w, h, this.settings);
    this.renderer.attachEnvironment(this.sceneMgr.scene);

    this.audio = new AudioManager(this.settings);
    this.audio.attachCamera(this.sceneMgr.camera);

    const maxAniso = this.renderer.instance.capabilities.getMaxAnisotropy();
    this.env = new Environment(
      this.sceneMgr.scene,
      this.assets,
      this.collision,
      maxAniso,
      this.renderer.isSoftwareGl,
      this.settings.graphicsQuality
    );

    this.player = new Player(
      this.sceneMgr.camera,
      this.collision,
      this.audio,
      this.settings,
      this.renderer.isSoftwareGl
    );

    this.monster = new Monster(
      this.sceneMgr.scene,
      this.env.materials,
      this.env.facility.navNodes,
      this.env.facility.patrolRoute,
      this.collision,
      this.audio
    );

    this.state = new GameState(
      this.player,
      this.env,
      this.monster,
      this.audio,
      this.events,
      this.saveManager,
      this.sceneMgr.camera,
      this.sceneMgr.scene
    );

    this.renderer.compile(this.sceneMgr.scene, this.sceneMgr.camera);

    this.loop = new GameLoop(
      this.renderer.instance,
      this.renderer.isSoftwareGl,
      (delta, elapsed) => this.tick(delta, elapsed)
    );

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.renderer.instance.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.loop.setPaused(true);
    });
    this.renderer.instance.domElement.addEventListener('webglcontextrestored', () => {
      this.loop.setPaused(this.mode === 'paused');
    });

    this.loop.start();
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.sceneMgr.resize(w, h);
    this.renderer.applySettings(this.settings, w, h);
  }

  applySettings(next: GameSettings): void {
    this.settings = next;
    this.saveManager.saveSettings(next);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.applySettings(next, w, h);
    this.sceneMgr.applySettings(next);
    this.env.setQuality(next.graphicsQuality);
    this.player.flashlight.applySettings(next, this.renderer.isSoftwareGl);
    this.audio.applySettings(next);
  }

  startNewGame(): void {
    this.audio.startAmbient();
    this.state.startNewCampaign();
    this.mode = 'playing';
    this.loop.setPaused(false);
    this.emitHudSnapshot();
  }

  loadSavedGame(save: SaveData): void {
    this.audio.startAmbient();
    this.state.loadFromSave(save);
    this.mode = 'playing';
    this.loop.setPaused(false);
    this.emitHudSnapshot();
  }

  async reloadCheckpoint(): Promise<void> {
    const save = await this.saveManager.loadGame();
    if (save) {
      this.loadSavedGame(save);
    } else {
      this.startNewGame();
    }
  }

  setMode(mode: GameMode): void {
    this.mode = mode;
    const paused = mode === 'paused' || mode === 'gameover' || mode === 'ending';
    this.loop.setPaused(paused);
    if (mode !== 'playing') {
      this.input.clearHeld();
      this.input.exitPointerLock();
      this.audio.setChaseIntensity(0);
    }
    this.emitHudSnapshot();
  }

  toggleFlashlight(): void {
    if (this.mode !== 'playing') return;
    if (this.player.isHiding) {
      this.events.emit('toast', { message: 'Cannot use flashlight while hiding', tone: 'warning' });
      return;
    }
    const on = this.player.flashlight.toggle();
    this.audio.play('flashlight_click');
    if (!on && this.player.flashlight.battery <= 0.1) {
      this.events.emit('toast', { message: 'Flashlight battery depleted', tone: 'danger' });
    }
    this.emitHudSnapshot();
  }

  reloadBattery(): void {
    if (this.mode !== 'playing') return;
    if (this.player.useBatteryCell()) {
      this.audio.play('pickup');
      this.events.emit('toast', { message: 'Flashlight recharged (+45%)', tone: 'success' });
      this.emitHudSnapshot();
    } else {
      this.events.emit('toast', { message: 'Battery full or no spare cells', tone: 'info' });
    }
  }

  interact(): void {
    if (this.mode !== 'playing') return;
    this.state.handleInteract(this.elapsedClock);
    this.emitHudSnapshot();
  }

  getHudSnapshot(): HudSnapshot {
    return {
      chapter: this.state.objectives.chapter,
      objectiveText: this.state.objectives.getCurrentText(),
      battery: this.player.flashlight.battery,
      flashlightOn: this.player.flashlight.enabled,
      isRunning: this.player.controller.isRunning,
      isCrouching: this.player.controller.isCrouching,
      isHiding: this.player.isHiding,
      interactPrompt: this.state.interaction.currentTarget?.prompt ?? null,
      batteryCellsCount: this.player.inventory.count('battery_cell'),
      lowBattery: this.player.flashlight.isLowBattery(),
      checkpointLabel: this.state.checkpoints.currentCheckpointLabel,
    };
  }

  private emitHudSnapshot(force = false): void {
    if (!this.onHudSync) return;
    const next = this.getHudSnapshot();
    const prev = this.lastHud;
    if (
      !force &&
      prev &&
      prev.chapter === next.chapter &&
      prev.objectiveText === next.objectiveText &&
      Math.ceil(prev.battery) === Math.ceil(next.battery) &&
      prev.flashlightOn === next.flashlightOn &&
      prev.isRunning === next.isRunning &&
      prev.isCrouching === next.isCrouching &&
      prev.isHiding === next.isHiding &&
      prev.interactPrompt === next.interactPrompt &&
      prev.batteryCellsCount === next.batteryCellsCount &&
      prev.lowBattery === next.lowBattery &&
      prev.checkpointLabel === next.checkpointLabel
    ) {
      return;
    }
    this.lastHud = next;
    this.onHudSync(next);
  }

  private tick(delta: number, elapsed: number): void {
    this.elapsedClock = elapsed;

    if (this.mode === 'menu') {
      // Atmospheric camera drift down the illuminated Central Corridor Spine
      this.sceneMgr.camera.position.set(
        Math.sin(elapsed * 0.22) * 0.65,
        1.85 + Math.sin(elapsed * 0.45) * 0.04,
        10.2
      );
      this.sceneMgr.camera.rotation.set(-0.05, Math.sin(elapsed * 0.16) * 0.14, 0);
      this.player.flashlight.light.intensity = 28;
      this.env.update(0.016, elapsed);
      this.renderer.render(this.sceneMgr.scene, this.sceneMgr.camera);
      return;
    }

    if (this.mode === 'playing') {
      this.input.consumeInput(this.inputState);
      this.player.update(delta, elapsed, this.inputState, this.settings);
      this.env.update(delta, elapsed);
      this.state.update(delta, elapsed, this.settings);

      this.hudSyncTimer += delta;
      if (this.hudSyncTimer >= 0.08) {
        this.hudSyncTimer = 0;
        this.emitHudSnapshot();
      }
    }

    this.renderer.render(this.sceneMgr.scene, this.sceneMgr.camera);
  }

  dispose(): void {
    this.loop.stop();
    this.resizeObserver.disconnect();
    this.input.dispose();
    this.audio.dispose();
    this.env.dispose();
    this.assets.dispose();
    this.renderer.dispose();
    this.events.clear();
  }
}
