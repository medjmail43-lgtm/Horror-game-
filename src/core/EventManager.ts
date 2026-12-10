export type GameEventMap = {
  objectiveChanged: { chapter: number; objectiveId: string; text: string };
  chapterChanged: { chapter: number; title: string; subtitle: string };
  subtitle: { speaker?: string; text: string; duration?: number };
  toast: { message: string; tone?: 'info' | 'warning' | 'danger' | 'success' };
  horrorPulse: { intensity: number };
  openDocument: { itemId: string };
  openKeypad: { doorId: string; expectedCode: string; label: string };
  openCCTV: void;
  playerCaught: void;
  gameEscaped: void;
  checkpointSaved: { label: string };
  stateChanged: void;
};

type Listener<T> = (payload: T) => void;

export class EventManager {
  private listeners = new Map<keyof GameEventMap, Set<Listener<never>>>();

  on<K extends keyof GameEventMap>(event: K, fn: Listener<GameEventMap[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn as Listener<never>);
    return () => {
      set?.delete(fn as Listener<never>);
    };
  }

  emit<K extends keyof GameEventMap>(event: K, payload: GameEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach((fn) => {
      (fn as Listener<GameEventMap[K]>)(payload);
    });
  }

  clear(): void {
    this.listeners.clear();
  }
}
