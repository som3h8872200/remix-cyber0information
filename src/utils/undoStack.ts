import { CyberEntry } from '../types/cyber';

export interface UndoDeleteRecord {
  token: string;
  entry: CyberEntry;
  deletedAt: number;
}

/**
 * Tracks multiple deleted entries by unique token (preserving insertion order)
 * so consecutive deletes never overwrite earlier undo actions.
 */
export class UndoDeleteStack {
  private readonly items = new Map<string, UndoDeleteRecord>();

  push(entry: CyberEntry): string {
    const token = `undo-${entry.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.items.set(token, { token, entry, deletedAt: Date.now() });
    return token;
  }

  restoreByToken(token: string): CyberEntry | null {
    const record = this.items.get(token);
    if (!record) return null;
    this.items.delete(token);
    return record.entry;
  }

  popLatest(): CyberEntry | null {
    let lastKey: string | null = null;
    for (const key of this.items.keys()) {
      lastKey = key;
    }
    if (!lastKey) return null;
    return this.restoreByToken(lastKey);
  }

  discardByToken(token: string): boolean {
    return this.items.delete(token);
  }

  size(): number {
    return this.items.size;
  }

  has(token: string): boolean {
    return this.items.has(token);
  }

  clear(): void {
    this.items.clear();
  }
}
