import { ITEMS_CATALOG, GameItem } from '../data/Items';

export class Inventory {
  private items: string[] = [];

  add(itemId: string): boolean {
    if (!ITEMS_CATALOG[itemId]) return false;
    if (itemId !== 'battery_cell' && this.items.includes(itemId)) {
      return false;
    }
    this.items.push(itemId);
    return true;
  }

  has(itemId: string): boolean {
    return this.items.includes(itemId);
  }

  removeOne(itemId: string): boolean {
    const idx = this.items.indexOf(itemId);
    if (idx === -1) return false;
    this.items.splice(idx, 1);
    return true;
  }

  count(itemId: string): number {
    let c = 0;
    for (const id of this.items) {
      if (id === itemId) c++;
    }
    return c;
  }

  getAllIds(): string[] {
    return [...this.items];
  }

  setAllIds(ids: string[]): void {
    this.items = ids.filter((id) => Boolean(ITEMS_CATALOG[id]));
  }

  getDetailedEntries(): Array<{ item: GameItem; quantity: number }> {
    const counts = new Map<string, number>();
    for (const id of this.items) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const result: Array<{ item: GameItem; quantity: number }> = [];
    counts.forEach((quantity, id) => {
      const item = ITEMS_CATALOG[id];
      if (item) result.push({ item, quantity });
    });
    return result;
  }
}
