import { describe, it, expect } from 'vitest';
import ar from '../locales/ar.json';
import en from '../locales/en.json';

function collectKeysAndCheckNonEmpty(
  obj: Record<string, unknown>,
  prefix = ''
): { keys: string[]; emptyKeys: string[] } {
  const keys: string[] = [];
  const emptyKeys: string[] = [];

  for (const [k, v] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const nested = collectKeysAndCheckNonEmpty(v as Record<string, unknown>, fullKey);
      keys.push(...nested.keys);
      emptyKeys.push(...nested.emptyKeys);
    } else {
      keys.push(fullKey);
      if (typeof v !== 'string' || v.trim().length === 0) {
        emptyKeys.push(fullKey);
      }
    }
  }

  return { keys: keys.sort(), emptyKeys };
}

describe('i18n translation parity', () => {
  it('ensures ar.json and en.json have identical nested keys and non-empty strings', () => {
    const arResult = collectKeysAndCheckNonEmpty(ar);
    const enResult = collectKeysAndCheckNonEmpty(en);

    expect(arResult.emptyKeys).toEqual([]);
    expect(enResult.emptyKeys).toEqual([]);
    expect(arResult.keys).toEqual(enResult.keys);
  });
});
