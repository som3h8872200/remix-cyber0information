import MiniSearch from 'minisearch';
import { CyberEntry } from '../types/cyber';

/**
 * Normalizes Arabic text for search indexing and querying:
 * - Strips Arabic diacritics (Tashkeel)
 * - Unifies Alef forms (أ إ آ ٱ -> ا)
 * - Unifies Teh Marbuta (ة -> ه)
 * - Unifies Alef Maksura (ى -> ي)
 * - Unifies Hamza carriers (ؤ -> و, ئ -> ي)
 */
export function normalizeArabicText(input: string): string {
  if (!input) return '';
  return input
    .normalize('NFKC')
    // Remove Arabic diacritics (harakat + tatweel)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    // Normalize Alef variants
    .replace(/[أإآٱ]/g, 'ا')
    // Normalize Teh Marbuta
    .replace(/ة/g, 'ه')
    // Normalize Alef Maksura
    .replace(/ى/g, 'ي')
    // Normalize Waw/Ya with Hamza
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase();
}

export interface SearchableDoc {
  id: string;
  title: string;
  titleEn: string;
  tool: string;
  description: string;
  commandsText: string;
  tagsText: string;
  mitreText: string;
  cveOrRef: string;
  notes: string;
  detection: string;
  mitigation: string;
}

function toSearchableDoc(entry: CyberEntry): SearchableDoc {
  return {
    id: entry.id,
    title: normalizeArabicText(entry.title),
    titleEn: normalizeArabicText(entry.titleEn || ''),
    tool: normalizeArabicText(entry.tool),
    description: normalizeArabicText(entry.description),
    commandsText: normalizeArabicText(
      (entry.commands || [])
        .map((c) => `${c.command} ${c.description} ${c.flagsExplanation || ''}`)
        .join(' ')
    ),
    tagsText: normalizeArabicText((entry.tags || []).join(' ')),
    mitreText: normalizeArabicText(
      [entry.mitreId || '', ...(entry.mitreIds || []), entry.phase].join(' ')
    ),
    cveOrRef: normalizeArabicText(entry.cveOrRef || ''),
    notes: normalizeArabicText(entry.notes || ''),
    detection: normalizeArabicText(entry.detection || ''),
    mitigation: normalizeArabicText(entry.mitigation || ''),
  };
}

export interface SearchIndexResult {
  matchedIds: string[];
  termsById: Record<string, string[]>;
}

export function createSearchIndex(entries: CyberEntry[]): MiniSearch<SearchableDoc> {
  const miniSearch = new MiniSearch<SearchableDoc>({
    fields: [
      'title',
      'titleEn',
      'tool',
      'tagsText',
      'commandsText',
      'description',
      'mitreText',
      'cveOrRef',
      'notes',
      'detection',
      'mitigation',
    ],
    storeFields: ['id'],
    tokenize: (text) => normalizeArabicText(text).split(/[\s,;|()[\]{}<>:"'`/\\]+/).filter(Boolean),
    processTerm: (term) => normalizeArabicText(term),
    searchOptions: {
      boost: {
        title: 4,
        titleEn: 3.5,
        tool: 4,
        tagsText: 3,
        cveOrRef: 3,
        mitreText: 2.5,
        commandsText: 2,
        description: 1.5,
      },
      fuzzy: 0.2,
      prefix: true,
      combineWith: 'AND',
    },
  });

  miniSearch.addAll(entries.map(toSearchableDoc));
  return miniSearch;
}

export function searchEntries(
  index: MiniSearch<SearchableDoc>,
  entries: CyberEntry[],
  rawQuery: string
): { entries: CyberEntry[]; matchedTerms: string[] } {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return { entries, matchedTerms: [] };
  }

  const normalizedQuery = normalizeArabicText(trimmed);
  let results = index.search(normalizedQuery);

  // Fallback to OR combination if AND returns 0 results for multi-word queries
  if (results.length === 0 && normalizedQuery.includes(' ')) {
    results = index.search(normalizedQuery, { combineWith: 'OR', fuzzy: 0.25, prefix: true });
  }

  const entryMap = new Map(entries.map((e) => [e.id, e]));
  const orderedEntries: CyberEntry[] = [];
  const termsSet = new Set<string>();

  for (const res of results) {
    const found = entryMap.get(res.id);
    if (found) {
      orderedEntries.push(found);
      if (Array.isArray(res.terms)) {
        res.terms.forEach((t) => termsSet.add(t));
      }
    }
  }

  // Also include raw query tokens for highlighting
  normalizedQuery
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .forEach((t) => termsSet.add(t));

  return {
    entries: orderedEntries,
    matchedTerms: Array.from(termsSet),
  };
}

/**
 * Splits text into segments indicating which parts match the normalized query terms
 * so React can safely render <mark> highlights without dangerouslySetInnerHTML.
 */
export function getHighlightSegments(
  text: string,
  terms: string[]
): Array<{ text: string; isMatch: boolean }> {
  if (!text || !terms || terms.length === 0) {
    return [{ text, isMatch: false }];
  }

  const normalizedTerms = Array.from(
    new Set(terms.map((t) => normalizeArabicText(t)).filter((t) => t.length >= 2))
  );
  if (normalizedTerms.length === 0) {
    return [{ text, isMatch: false }];
  }

  // Build mapping from normalized char index back to original string range
  const normChars: string[] = [];
  const origIndices: number[] = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const norm = normalizeArabicText(ch);
    if (norm.length > 0) {
      for (let k = 0; k < norm.length; k++) {
        normChars.push(norm[k]);
        origIndices.push(i);
      }
    }
  }

  const normStr = normChars.join('');
  const matchRanges: Array<[number, number]> = [];

  for (const term of normalizedTerms) {
    let startIdx = 0;
    while (startIdx < normStr.length) {
      const idx = normStr.indexOf(term, startIdx);
      if (idx === -1) break;
      const origStart = origIndices[idx];
      const origEndIdx = idx + term.length - 1;
      // Include trailing combining diacritics if any
      let origEnd = origIndices[origEndIdx] + 1;
      while (origEnd < text.length && /[\u064B-\u065F\u0670]/.test(text[origEnd])) {
        origEnd++;
      }
      matchRanges.push([origStart, origEnd]);
      startIdx = idx + term.length;
    }
  }

  if (matchRanges.length === 0) {
    return [{ text, isMatch: false }];
  }

  // Merge overlapping ranges
  matchRanges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [matchRanges[0]];
  for (let i = 1; i < matchRanges.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = matchRanges[i];
    if (curr[0] <= prev[1]) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push(curr);
    }
  }

  const segments: Array<{ text: string; isMatch: boolean }> = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), isMatch: false });
    }
    segments.push({ text: text.slice(start, end), isMatch: true });
    cursor = end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), isMatch: false });
  }

  return segments;
}
