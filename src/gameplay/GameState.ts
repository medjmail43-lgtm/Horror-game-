import * as THREE from 'three';
import { GameSettings } from '../config';
import { AudioManager } from '../core/AudioManager';
import { EventManager } from '../core/EventManager';
import { SaveData, SaveManager } from '../core/SaveManager';
import { ITEMS_CATALOG } from '../data/Items';
import { LAB_DOOR_CODE, SECURITY_DOOR_CODE } from '../data/Puzzles';
import { Environment } from '../environment/Environment';
import { Monster } from '../monster/Monster';
import { Player } from '../player/Player';
import { CheckpointManager } from './CheckpointManager';
import { InteractablePayload, InteractionSystem } from './InteractionSystem';
import { ObjectiveManager } from './ObjectiveManager';
import { PuzzleManager } from './PuzzleManager';

const _ambientSoundOffset = new THREE.Vector3();
const _trigPos = new THREE.Vector3();
const _monsterWakePos = new THREE.Vector3();

export class GameState {
  readonly objectives: ObjectiveManager;
  readonly puzzles = new PuzzleManager();
  readonly checkpoints: CheckpointManager;
  readonly interaction: InteractionSystem;

  private player: Player;
  private env: Environment;
  private monster: Monster;
  private audio: AudioManager;
  private events: EventManager;
  private collectedWorldIds = new Set<string>();
  private triggeredEvents = new Set<string>();
  private heartbeatCooldown = 0;
  private radioCueCooldown = 0;
  private pulseEmitCooldown = 0;
  escaped = false;

  constructor(
    player: Player,
    env: Environment,
    monster: Monster,
    audio: AudioManager,
    events: EventManager,
    saveManager: SaveManager,
    camera: THREE.Camera,
    scene: THREE.Scene
  ) {
    this.player = player;
    this.env = env;
    this.monster = monster;
    this.audio = audio;
    this.events = events;
    this.objectives = new ObjectiveManager(events);
    this.checkpoints = new CheckpointManager(saveManager, events);
    this.interaction = new InteractionSystem(camera, scene);
  }

  startNewCampaign(): void {
    this.escaped = false;
    this.collectedWorldIds.clear();
    this.triggeredEvents.clear();
    this.puzzles.reset();

    // Reset pickups
    this.env.facility.pickups.forEach((p) => {
      p.collected = false;
      p.group.visible = true;
    });

    // Reset doors
    this.env.facility.doors.forEach((d) => {
      d.setOpen(false);
    });
    const lockMap: Record<string, boolean> = {
      door_reception_hall: false,
      door_maint_office: false,
      door_electrical: true,
      door_storage: false,
      door_security: true,
      door_lab: true,
      door_restricted: true,
    };
    this.env.facility.doors.forEach((d, id) => {
      if (lockMap[id]) d.locked = true;
      else d.unlock();
    });

    // Reset visuals
    this.env.facility.breakerLedMat.color.setHex(0xb9382c);
    this.env.facility.breakerLedMat.emissive.setHex(0xb9382c);
    this.env.facility.labPowerLedMat.color.setHex(0xb9382c);
    this.env.facility.labPowerLedMat.emissive.setHex(0xb9382c);
    this.env.facility.escapeLiftLedMat.color.setHex(0xb9382c);
    this.env.facility.escapeLiftLedMat.emissive.setHex(0xb9382c);
    this.env.facility.generators.forEach((g) => {
      g.activated = false;
      g.ledMat.color.setHex(0xb9382c);
      g.ledMat.emissive.setHex(0xb9382c);
    });
    this.env.facility.relays.forEach((r) => {
      r.aligned = false;
      r.ringMesh.rotation.z = 0;
      r.ledMat.color.setHex(0xb9382c);
      r.ledMat.emissive.setHex(0xb9382c);
    });

    this.env.lighting.setPowerRestored(false);
    this.env.lighting.setLabPowerRestored(false);

    this.player.inventory.setAllIds([]);
    this.player.flashlight.setState(true, 100);
    this.player.resetToSpawn([0, 0, 19.5], 0);
    this.monster.setVisibleAndActive(false, new THREE.Vector3(0, 0, -8));

    this.objectives.setProgress(1, 'obj_explore_reception', true);
    this.events.emit('subtitle', {
      speaker: 'DISPATCH',
      text: 'Welcome to Facility 09. Inspect Reception and check the Maintenance Office.',
      duration: 5.5,
    });
    void this.saveNow('cp_start', 'Reception Entrance');
  }

  loadFromSave(save: SaveData): void {
    this.escaped = false;
    this.puzzles.loadState(save.puzzleState);
    this.collectedWorldIds = new Set(save.collectedWorldIds);
    this.triggeredEvents = new Set(save.triggeredEvents);

    this.env.facility.pickups.forEach((p) => {
      const taken = this.collectedWorldIds.has(p.worldId);
      p.collected = taken;
      p.group.visible = !taken;
    });

    this.env.facility.doors.forEach((d, id) => {
      d.setOpen(false);
      if (save.unlockedDoors.includes(id)) {
        d.unlock();
      }
    });

    if (this.puzzles.state.fuseInstalled) {
      this.env.facility.breakerLedMat.color.setHex(0x4c8c64);
      this.env.facility.breakerLedMat.emissive.setHex(0x4c8c64);
    }

    this.env.lighting.setPowerRestored(this.puzzles.state.generatorsSolved);
    this.env.lighting.setLabPowerRestored(this.puzzles.state.labPowerRestored);
    if (this.puzzles.state.labPowerRestored) {
      this.env.facility.labPowerLedMat.color.setHex(0x4c8c64);
      this.env.facility.labPowerLedMat.emissive.setHex(0x4c8c64);
    }

    this.env.facility.generators.forEach((g, id) => {
      const on = this.puzzles.state.generatorsSolved || this.puzzles.state.generatorSequence.includes(id);
      g.activated = on;
      g.ledMat.color.setHex(on ? 0x4c8c64 : 0xb9382c);
      g.ledMat.emissive.setHex(on ? 0x4c8c64 : 0xb9382c);
    });

    this.env.facility.relays.forEach((r, idx) => {
      const aligned = Boolean(this.puzzles.state.relaysAligned[idx]);
      r.aligned = aligned;
      r.ringMesh.rotation.x = aligned ? Math.PI / 2 : 0;
      r.ledMat.color.setHex(aligned ? 0x4c8c64 : 0xb9382c);
      r.ledMat.emissive.setHex(aligned ? 0x4c8c64 : 0xb9382c);
    });

    if (this.puzzles.state.chamberSolved) {
      this.env.facility.escapeLiftLedMat.color.setHex(0x4c8c64);
      this.env.facility.escapeLiftLedMat.emissive.setHex(0x4c8c64);
    }

    this.player.inventory.setAllIds(save.inventory);
    this.player.flashlight.setState(save.flashlightOn, save.battery);
    this.player.resetToSpawn(save.playerPosition, save.playerYaw);

    this.monster.setVisibleAndActive(
      save.monsterActive,
      new THREE.Vector3(save.monsterPosition[0], 0, save.monsterPosition[2])
    );

    this.objectives.setProgress(save.chapter, save.objectiveId, false);
    this.checkpoints.currentCheckpointId = save.checkpointId;
    this.checkpoints.currentCheckpointLabel = save.checkpointLabel;
    this.events.emit('stateChanged', undefined);
  }

  private buildSavePayload(): Omit<SaveData, 'version' | 'savedAt' | 'checkpointId' | 'checkpointLabel'> {
    const unlockedDoors: string[] = [];
    this.env.facility.doors.forEach((d, id) => {
      if (!d.locked) unlockedDoors.push(id);
    });
    return {
      chapter: this.objectives.chapter,
      objectiveId: this.objectives.objectiveId,
      playerPosition: [this.player.controller.position.x, 0, this.player.controller.position.z],
      playerYaw: this.player.cameraCtrl.yaw,
      battery: this.player.flashlight.battery,
      flashlightOn: this.player.flashlight.enabled,
      inventory: this.player.inventory.getAllIds(),
      collectedWorldIds: Array.from(this.collectedWorldIds),
      unlockedDoors,
      triggeredEvents: Array.from(this.triggeredEvents),
      puzzleState: this.puzzles.state,
      monsterActive: this.monster.ai.active,
      monsterPosition: [this.monster.ai.position.x, 0, this.monster.ai.position.z],
    };
  }

  async saveNow(id: string, label: string): Promise<void> {
    await this.checkpoints.saveCheckpoint(id, label, this.buildSavePayload());
  }

  formatPrompt(payload: InteractablePayload): string {
    if (this.player.isHiding) {
      return 'Tap Interact [E] to exit locker';
    }
    switch (payload.type) {
      case 'door': {
        const d = payload.door;
        if (!d.locked) return `${d.isOpen ? 'Close' : 'Open'} ${d.label}`;
        if (d.requiresPower && !this.puzzles.state.generatorsSolved) {
          return `${d.label} — Power unavailable`;
        }
        if (d.id === 'door_lab' && !this.puzzles.state.labPowerRestored) {
          return `${d.label} — Requires Lab Auxiliary Power`;
        }
        if (d.keypadCode && (!d.requiredKeyId || this.player.inventory.has(d.requiredKeyId))) {
          return `Enter Keypad Code — ${d.label}`;
        }
        if (d.requiredKeyId) {
          const itemName = ITEMS_CATALOG[d.requiredKeyId]?.name ?? 'Key';
          return this.player.inventory.has(d.requiredKeyId)
            ? `Unlock ${d.label} (${itemName})`
            : `Locked — Requires ${itemName}`;
        }
        return `Locked — ${d.label}`;
      }
      case 'locker':
        return 'Hide inside Steel Locker';
      case 'pickup': {
        const item = ITEMS_CATALOG[payload.pickup.itemId];
        return `Pick up ${item?.name ?? 'Item'}`;
      }
      case 'breaker':
        if (this.puzzles.state.fuseInstalled) return 'Main Breaker (Fuse 04-B Installed)';
        return this.player.inventory.has('item_fuse_04b')
          ? 'Install High-Voltage Fuse 04-B'
          : 'Main Breaker — Missing Fuse 04-B';
      case 'generator': {
        const g = payload.generator;
        if (g.activated) return `Generator ${g.id} (Online)`;
        return `Engage Generator ${g.id}`;
      }
      case 'cctv':
        return this.puzzles.state.generatorsSolved
          ? 'Operate Surveillance Terminal'
          : 'Surveillance Terminal — No Power';
      case 'lab_power':
        return this.puzzles.state.labPowerRestored
          ? 'Lab Auxiliary Power (Active)'
          : 'Restore Lab Auxiliary Power';
      case 'relay':
        return payload.relay.aligned
          ? `Containment Relay ${payload.relay.index + 1} (Aligned)`
          : `Align Containment Relay ${payload.relay.index + 1}`;
      case 'escape_lift':
        return this.puzzles.state.chamberSolved
          ? 'Activate Emergency Escape Lift'
          : 'Escape Lift Offline — Align 3 Chamber Relays';
    }
  }

  handleInteract(nowSec: number): void {
    if (this.player.isHiding) {
      this.player.exitLocker();
      this.audio.play('door_open', 0.65);
      return;
    }

    const target = this.interaction.currentTarget;
    if (!target) return;
    const p = target.payload;

    switch (p.type) {
      case 'locker': {
        this.player.enterLocker(p.locker);
        this.audio.play('door_open', 0.6);
        this.events.emit('toast', { message: 'Hiding inside locker — stay quiet', tone: 'info' });
        break;
      }

      case 'door': {
        const d = p.door;
        if (!d.locked) {
          d.setOpen(!d.isOpen);
          this.audio.play('door_open');
          this.monster.ai.hearing.reportNoise(d.group.position, 10.5, nowSec);
          if (d.id === 'door_maint_office' && this.objectives.objectiveId === 'obj_explore_reception') {
            this.objectives.setProgress(1, 'obj_find_maint_key');
          }
          return;
        }

        if (d.requiresPower && !this.puzzles.state.generatorsSolved) {
          this.audio.play('door_locked');
          this.events.emit('toast', { message: 'Power unavailable — restore generators first', tone: 'warning' });
          return;
        }

        if (d.id === 'door_lab' && !this.puzzles.state.labPowerRestored) {
          this.audio.play('door_locked');
          this.events.emit('toast', {
            message: 'Lab Auxiliary Power offline — flip switch in Security Room',
            tone: 'warning',
          });
          return;
        }

        if (d.requiredKeyId && !this.player.inventory.has(d.requiredKeyId)) {
          this.audio.play('door_locked');
          const keyName = ITEMS_CATALOG[d.requiredKeyId]?.name ?? 'Key';
          this.events.emit('toast', { message: `Requires ${keyName}`, tone: 'warning' });
          return;
        }

        if (d.keypadCode) {
          this.events.emit('openKeypad', {
            doorId: d.id,
            expectedCode: d.keypadCode,
            label: d.label,
          });
          return;
        }

        // Key-only unlock
        d.unlock();
        d.setOpen(true);
        this.audio.play('door_open');
        this.events.emit('toast', { message: `Unlocked ${d.label}`, tone: 'success' });
        if (d.id === 'door_restricted') {
          this.objectives.setProgress(5, 'obj_align_relays');
        }
        break;
      }

      case 'pickup': {
        const wp = p.pickup;
        if (wp.collected) return;
        wp.collected = true;
        wp.group.visible = false;
        this.collectedWorldIds.add(wp.worldId);
        this.player.inventory.add(wp.itemId);
        this.audio.play('pickup');
        this.events.emit('stateChanged', undefined);

        const item = ITEMS_CATALOG[wp.itemId];
        if (item) {
          this.events.emit('toast', { message: `Collected: ${item.name}`, tone: 'success' });
          if (item.type === 'document' || item.type === 'recording') {
            this.events.emit('openDocument', { itemId: wp.itemId });
          }
        }

        // Story triggers from key pickups
        if (wp.itemId === 'doc_shift_memo' && this.objectives.objectiveId === 'obj_explore_reception') {
          this.objectives.setProgress(1, 'obj_find_maint_key');
        } else if (wp.itemId === 'key_maintenance') {
          this.audio.play('radio_static');
          this.objectives.setProgress(2, 'obj_find_fuse');
          this.events.emit('subtitle', {
            speaker: 'RADIO',
            text: '...static... maintenance grid collapsed... spare fuse 04-B in East Storage...',
            duration: 6,
          });
          void this.saveNow('cp_maint_key', 'Maintenance Office');
        } else if (wp.itemId === 'item_fuse_04b') {
          this.objectives.setProgress(2, 'obj_install_fuse');
        } else if (wp.itemId === 'key_containment') {
          this.objectives.setProgress(5, 'obj_enter_restricted');
          void this.saveNow('cp_lab_key', 'Research Laboratory');
        }
        break;
      }

      case 'breaker': {
        if (this.puzzles.state.fuseInstalled) {
          this.events.emit('toast', { message: 'Main Breaker online — engage generators ALPHA -> GAMMA -> BETA', tone: 'info' });
          return;
        }
        if (!this.player.inventory.has('item_fuse_04b')) {
          this.audio.play('door_locked');
          this.events.emit('toast', { message: 'Missing High-Voltage Fuse 04-B (check Storage)', tone: 'warning' });
          return;
        }
        this.player.inventory.removeOne('item_fuse_04b');
        this.puzzles.installFuse();
        this.env.facility.breakerLedMat.color.setHex(0x4c8c64);
        this.env.facility.breakerLedMat.emissive.setHex(0x4c8c64);
        this.audio.play('pickup');
        this.objectives.setProgress(2, 'obj_start_generators');
        this.events.emit('toast', { message: 'Fuse installed! Sequence: ALPHA -> GAMMA -> BETA', tone: 'success' });
        this.events.emit('stateChanged', undefined);
        break;
      }

      case 'generator': {
        const g = p.generator;
        const result = this.puzzles.pressGenerator(g.id as 'ALPHA' | 'GAMMA' | 'BETA');
        if (result === 'no_fuse') {
          this.audio.play('door_locked');
          this.events.emit('toast', { message: 'Install Fuse 04-B in the Main Breaker first', tone: 'warning' });
          return;
        }
        if (result === 'wrong') {
          this.audio.play('metal_clang');
          this.env.facility.generators.forEach((gen) => {
            gen.activated = false;
            gen.ledMat.color.setHex(0xb9382c);
            gen.ledMat.emissive.setHex(0xb9382c);
          });
          this.events.emit('toast', {
            message: 'Wrong order! Breaker tripped — restart: ALPHA -> GAMMA -> BETA',
            tone: 'danger',
          });
          return;
        }
        if (result === 'already') {
          this.events.emit('toast', { message: `Generator ${g.id} is already running`, tone: 'info' });
          return;
        }

        g.activated = true;
        g.ledMat.color.setHex(0x4c8c64);
        g.ledMat.emissive.setHex(0x4c8c64);
        this.audio.play('generator_start');
        this.monster.ai.hearing.reportNoise(g.position, 16, nowSec);

        if (result === 'solved') {
          this.env.lighting.setPowerRestored(true);
          this.objectives.setProgress(3, 'obj_unlock_security');
          // Awaken The Observer in the North Corridor
          this.monster.setVisibleAndActive(true, new THREE.Vector3(0, 0, -7.5));
          this.audio.play('monster_detect', 0.65);
          this.events.emit('horrorPulse', { intensity: 0.9 });
          this.events.emit('subtitle', {
            speaker: 'FACILITY 09',
            text: 'Auxiliary grid restored. Something just woke up in the North Corridor.',
            duration: 6,
          });
          void this.saveNow('cp_power_on', 'Electrical Room — Power Restored');
        } else {
          const step = this.puzzles.state.generatorSequence.length;
          this.events.emit('toast', { message: `Generator ${g.id} online (${step}/3)`, tone: 'success' });
        }
        break;
      }

      case 'cctv': {
        if (!this.puzzles.state.generatorsSolved) {
          this.audio.play('door_locked');
          this.events.emit('toast', { message: 'CCTV terminal has no power', tone: 'warning' });
          return;
        }
        this.audio.play('keypad_beep');
        this.puzzles.markCctvInspected();
        this.events.emit('openCCTV', undefined);
        break;
      }

      case 'lab_power': {
        if (this.puzzles.restoreLabPower()) {
          this.env.lighting.setLabPowerRestored(true);
          this.env.facility.labPowerLedMat.color.setHex(0x4c8c64);
          this.env.facility.labPowerLedMat.emissive.setHex(0x4c8c64);
          this.audio.play('generator_start', 0.7);
          this.objectives.setProgress(4, 'obj_unlock_lab');
          this.events.emit('toast', { message: 'Lab Auxiliary Power online', tone: 'success' });
          void this.saveNow('cp_lab_power', 'Security Control Room');
        }
        break;
      }

      case 'relay': {
        const r = p.relay;
        const res = this.puzzles.alignRelay(r.index);
        if (res === 'already') return;
        r.aligned = true;
        r.ringMesh.rotation.x = Math.PI / 2;
        r.ledMat.color.setHex(0x4c8c64);
        r.ledMat.emissive.setHex(0x4c8c64);
        this.audio.play('generator_start', 0.55);
        this.monster.ai.hearing.reportNoise(this.player.controller.position, 14, nowSec);

        if (res === 'solved') {
          this.env.facility.escapeLiftLedMat.color.setHex(0x4c8c64);
          this.env.facility.escapeLiftLedMat.emissive.setHex(0x4c8c64);
          this.objectives.setProgress(5, 'obj_escape_lift');
          this.events.emit('toast', { message: 'All Containment Relays aligned — Escape Lift unlocked!', tone: 'success' });
          this.events.emit('subtitle', {
            speaker: 'FACILITY 09',
            text: 'Escape Lift pressurized at the north bulkhead. Run!',
            duration: 5.5,
          });
        } else {
          const count = this.puzzles.state.relaysAligned.filter(Boolean).length;
          this.events.emit('toast', { message: `Containment Relay aligned (${count}/3)`, tone: 'success' });
        }
        break;
      }

      case 'escape_lift': {
        if (!this.puzzles.state.chamberSolved) {
          this.audio.play('door_locked');
          this.events.emit('toast', { message: 'Align all 3 Containment Relays first', tone: 'warning' });
          return;
        }
        this.escaped = true;
        this.audio.play('door_open');
        this.events.emit('gameEscaped', undefined);
        break;
      }
    }
  }

  submitKeypadCode(doorId: string, code: string): boolean {
    const door = this.env.facility.doors.get(doorId);
    if (!door) return false;
    const expected = doorId === 'door_security' ? SECURITY_DOOR_CODE : LAB_DOOR_CODE;
    if (code !== expected) {
      this.audio.play('door_locked');
      return false;
    }
    door.unlock();
    door.setOpen(true);
    this.audio.play('door_open');
    if (doorId === 'door_security') {
      this.puzzles.markSecurityCodeEntered();
      this.objectives.setProgress(4, 'obj_inspect_cctv');
    } else if (doorId === 'door_lab') {
      this.puzzles.markLabCodeEntered();
      this.objectives.setProgress(4, 'obj_search_lab');
    }
    this.events.emit('toast', { message: `Access Granted: ${door.label}`, tone: 'success' });
    return true;
  }

  update(delta: number, nowSec: number, _settings: GameSettings): void {
    // Feed player movement noise to monster hearing
    if (this.player.controller.lastNoiseRadius > 0.5 && this.monster.ai.active) {
      this.monster.ai.hearing.reportNoise(
        this.player.controller.position,
        this.player.controller.lastNoiseRadius,
        nowSec
      );
    }

    // Update raycast target (15Hz over cached interactable proxies)
    this.interaction.update(delta, (payload) => this.formatPrompt(payload));

    // Check environmental horror trigger zones
    const px = this.player.controller.position.x;
    const pz = this.player.controller.position.z;
    for (const trig of this.env.facility.triggers) {
      if (trig.triggered) continue;
      if (px >= trig.minX && px <= trig.maxX && pz >= trig.minZ && pz <= trig.maxZ) {
        trig.triggered = true;
        this.fireHorrorTrigger(trig.id);
      }
    }

    // Update Monster AI
    const monsterRes = this.monster.update(
      delta,
      nowSec,
      this.player.controller.position,
      this.player.isHiding,
      this.player.controller.isCrouching,
      this.player.flashlight.enabled
    );

    if (monsterRes.dangerLevel > 0.55) {
      this.heartbeatCooldown -= delta;
      if (this.heartbeatCooldown <= 0) {
        this.heartbeatCooldown = monsterRes.dangerLevel > 0.85 ? 0.65 : 1.05;
        this.audio.play('heartbeat', monsterRes.dangerLevel);
      }
      this.pulseEmitCooldown -= delta;
      if (this.pulseEmitCooldown <= 0) {
        this.pulseEmitCooldown = 0.24;
        this.events.emit('horrorPulse', { intensity: monsterRes.dangerLevel });
      }
    } else {
      this.pulseEmitCooldown = 0;
    }

    if (monsterRes.caughtPlayer && this.player.alive) {
      this.player.alive = false;
      this.audio.play('monster_detect', 1.0);
      this.events.emit('playerCaught', undefined);
    }

    // Periodic ambient metallic/radio atmosphere
    this.radioCueCooldown -= delta;
    if (this.radioCueCooldown <= 0) {
      this.radioCueCooldown = 26 + Math.random() * 18;
      _ambientSoundOffset.set(
        px + (Math.random() - 0.5) * 18,
        1.5,
        pz + (Math.random() - 0.5) * 18
      );
      this.audio.playSpatial('metal_clang', _ambientSoundOffset, 22);
    }
  }

  private fireHorrorTrigger(id: string): void {
    this.triggeredEvents.add(id);
    if (id === 'trig_corridor_first') {
      _trigPos.set(0, 1.5, -2);
      this.audio.playSpatial('metal_clang', _trigPos, 24);
      this.events.emit('subtitle', {
        text: '[Metallic clatter echoes from the far end of the corridor...]',
        duration: 4,
      });
    } else if (id === 'trig_storage_clang') {
      _trigPos.set(14, 1.5, 2);
      this.audio.playSpatial('monster_breath', _trigPos, 20);
      this.events.emit('horrorPulse', { intensity: 0.45 });
    } else if (id === 'trig_corridor_blackout') {
      this.env.lighting.blackoutCorridor();
      this.audio.play('radio_static', 0.65);
      // Close reception door behind player softly for tension
      const recDoor = this.env.facility.doors.get('door_reception_hall');
      if (recDoor && recDoor.isOpen) {
        recDoor.setOpen(false);
        this.audio.playSpatial('door_open', recDoor.group.position, 22);
      }
      this.events.emit('horrorPulse', { intensity: 0.6 });
    } else if (id === 'trig_restricted_pulse') {
      this.audio.play('monster_breath', 0.75);
      // Move monster closer to patrol the northern half if far away
      if (this.monster.ai.position.z > 2) {
        _monsterWakePos.set(0, 0, -8.5);
        this.monster.setVisibleAndActive(true, _monsterWakePos);
      }
      this.events.emit('horrorPulse', { intensity: 0.75 });
    }
  }
}
