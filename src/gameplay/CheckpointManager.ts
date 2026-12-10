import { SaveData, SaveManager } from '../core/SaveManager';
import { EventManager } from '../core/EventManager';

export class CheckpointManager {
  private saveManager: SaveManager;
  private events: EventManager;
  currentCheckpointId = 'cp_reception';
  currentCheckpointLabel = 'Reception Intake';

  constructor(saveManager: SaveManager, events: EventManager) {
    this.saveManager = saveManager;
    this.events = events;
  }

  async saveCheckpoint(
    id: string,
    label: string,
    data: Omit<SaveData, 'version' | 'savedAt' | 'checkpointId' | 'checkpointLabel'>
  ): Promise<void> {
    this.currentCheckpointId = id;
    this.currentCheckpointLabel = label;
    await this.saveManager.saveGame({
      ...data,
      version: 1,
      savedAt: Date.now(),
      checkpointId: id,
      checkpointLabel: label,
    });
    this.events.emit('checkpointSaved', { label });
  }
}
