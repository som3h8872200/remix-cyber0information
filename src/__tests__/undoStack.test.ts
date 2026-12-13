import { describe, it, expect } from 'vitest';
import { UndoDeleteStack } from '../utils/undoStack';
import { CyberEntry } from '../types/cyber';

const makeEntry = (id: string, title: string): CyberEntry => ({
  id,
  title,
  category: 'web',
  phase: 'Initial Access',
  tool: 'FFUF',
  difficulty: 'Beginner',
  targetOS: 'Web',
  description: 'Test description',
  commands: [{ id: `c-${id}`, command: 'echo test', description: 'test' }],
  tags: ['test'],
  createdAt: '2026-03-01T00:00:00.000Z',
  updatedAt: '2026-03-01T00:00:00.000Z',
});

describe('UndoDeleteStack', () => {
  it('supports consecutive deletes and restores any deleted entry independently by token', () => {
    const stack = new UndoDeleteStack();
    const entryA = makeEntry('entry-a', 'Entry A');
    const entryB = makeEntry('entry-b', 'Entry B');

    const tokenA = stack.push(entryA);
    const tokenB = stack.push(entryB);

    expect(stack.size()).toBe(2);
    expect(stack.has(tokenA)).toBe(true);
    expect(stack.has(tokenB)).toBe(true);

    // Restore older entry A first; entry B remains available
    const restoredA = stack.restoreByToken(tokenA);
    expect(restoredA?.id).toBe('entry-a');
    expect(stack.size()).toBe(1);
    expect(stack.has(tokenA)).toBe(false);
    expect(stack.has(tokenB)).toBe(true);

    // Second restore with same token returns null
    expect(stack.restoreByToken(tokenA)).toBeNull();

    // Restore entry B
    const restoredB = stack.restoreByToken(tokenB);
    expect(restoredB?.id).toBe('entry-b');
    expect(stack.size()).toBe(0);
  });

  it('pops latest entry in LIFO order and supports discard/clear', () => {
    const stack = new UndoDeleteStack();
    stack.push(makeEntry('1', 'One'));
    const t2 = stack.push(makeEntry('2', 'Two'));
    stack.push(makeEntry('3', 'Three'));

    expect(stack.popLatest()?.id).toBe('3');
    expect(stack.discardByToken(t2)).toBe(true);
    expect(stack.size()).toBe(1);
    stack.clear();
    expect(stack.size()).toBe(0);
  });
});
