import { describe, it, expect } from 'vitest';
import {
  normalizeArabicText,
  createSearchIndex,
  searchEntries,
  getHighlightSegments,
} from '../utils/search';
import { INITIAL_ENTRIES } from '../data/initialData';

describe('search & Arabic normalization', () => {
  it('normalizes Arabic diacritics, Alef variants, Teh Marbuta, and Alef Maksura', () => {
    const raw = 'أَسْتِغْلالُ الثَّغْرَةِ فِي إِدَارَةِ الأَنْظِمَةِ وَالمُحتَوَى';
    const normalized = normalizeArabicText(raw);
    expect(normalized).toBe('استغلال الثغره في اداره الانظمه والمحتوي');
  });

  it('ranks exact tool/title matches using MiniSearch', () => {
    const index = createSearchIndex(INITIAL_ENTRIES);
    const result = searchEntries(index, INITIAL_ENTRIES, 'sqlmap');
    expect(result.entries.length).toBeGreaterThan(0);
    expect(result.entries[0].tool.toLowerCase()).toContain('sqlmap');
  });

  it('finds entries with Arabic normalized queries (hamza and teh marbuta differences)', () => {
    const index = createSearchIndex(INITIAL_ENTRIES);
    const result = searchEntries(index, INITIAL_ENTRIES, 'استطلاع الشبكه');
    expect(result.entries.length).toBeGreaterThan(0);
  });

  it('supports fuzzy typo tolerance', () => {
    const index = createSearchIndex(INITIAL_ENTRIES);
    // Intentional typo: mimikats instead of mimikatz
    const result = searchEntries(index, INITIAL_ENTRIES, 'mimikats');
    expect(result.entries.some((e) => e.tool.toLowerCase() === 'mimikatz')).toBe(true);
  });

  it('produces safe highlight segments preserving original Arabic diacritics/text', () => {
    const segments = getHighlightSegments('فحص الشبكة باستخدام أداة Nmap السريعة', ['nmap', 'شبكه']);
    const matchedTexts = segments.filter((s) => s.isMatch).map((s) => s.text);
    expect(matchedTexts).toContain('Nmap');
    expect(segments.map((s) => s.text).join('')).toBe('فحص الشبكة باستخدام أداة Nmap السريعة');
  });
});
