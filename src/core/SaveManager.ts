import { DEFAULT_SETTINGS, GameSettings } from '../config';
import { PuzzleState, INITIAL_PUZZLE_STATE } from '../data/Puzzles';
import { ObjectiveId } from '../data/Objectives';

const SETTINGS_STORAGE_KEY = 'the_last_shift_settings_v1';
const DB_NAME = 'the_last_shift_db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const SAVE_KEY = 'active_campaign';

export interface SaveData {
  version: number;
  savedAt: number;
  chapter: number;
  objectiveId: ObjectiveId;
  checkpointId: string;
  checkpointLabel: string;
  playerPosition: [number, number, number];
  playerYaw: number;
  battery: number;
  flashlightOn: boolean;
  inventory: string[];
  collectedWorldIds: string[];
  unlockedDoors: string[];
  triggeredEvents: string[];
  puzzleState: PuzzleState;
  monsterActive: boolean;
  monsterPosition: [number, number, number];
}

export class SaveManager {
  private dbPromise: Promise<IDBDatabase> | null = null;

  loadSettings(): GameSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return { ...DEFAULT_SETTINGS, ...parsed };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(settings: GameSettings): void {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore private-browsing storage quota failures
    }
  }

  private openDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Failed to open save DB'));
    });
    return this.dbPromise;
  }

  async saveGame(data: SaveData): Promise<void> {
    try {
      const db = await this.openDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(data, SAVE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Failed to write save'));
      });
    } catch {
      try {
        localStorage.setItem('the_last_shift_fallback_save', JSON.stringify(data));
      } catch {
        // Ignore
      }
    }
  }

  async loadGame(): Promise<SaveData | null> {
    try {
      const db = await this.openDB();
      const result = await new Promise<SaveData | null>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(SAVE_KEY);
        req.onsuccess = () => resolve((req.result as SaveData | undefined) ?? null);
        req.onerror = () => reject(req.error);
      });
      if (result) {
        return {
          ...result,
          puzzleState: { ...INITIAL_PUZZLE_STATE, ...result.puzzleState },
        };
      }
    } catch {
      // Fall through to localStorage fallback
    }

    try {
      const raw = localStorage.getItem('the_last_shift_fallback_save');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SaveData;
      return {
        ...parsed,
        puzzleState: { ...INITIAL_PUZZLE_STATE, ...parsed.puzzleState },
      };
    } catch {
      return null;
    }
  }

  async hasSave(): Promise<boolean> {
    const save = await this.loadGame();
    return save !== null;
  }

  async clearSave(): Promise<void> {
    try {
      const db = await this.openDB();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(SAVE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignore
    }
    try {
      localStorage.removeItem('the_last_shift_fallback_save');
    } catch {
      // Ignore
    }
  }
}
