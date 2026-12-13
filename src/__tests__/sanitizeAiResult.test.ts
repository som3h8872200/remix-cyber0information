import { describe, it, expect } from 'vitest';
import { sanitizeAiResult } from '../services/openrouter';

describe('sanitizeAiResult', () => {
  it('validates and preserves valid fields including new optional fields', () => {
    const raw = {
      title: 'استغلال Kerberoasting عبر Impacket',
      titleEn: 'Kerberoasting via Impacket',
      category: 'active_directory',
      phase: 'Credential Access',
      tool: 'impacket',
      difficulty: 'Advanced',
      targetOS: 'Windows',
      description: 'طلب تذاكر خدمة TGS وكسرها دون اتصال.',
      commands: [
        {
          command: 'GetUserSPNs.py corp.local/user:pass -request',
          description: 'استخراج تجزئات TGS',
          flagsExplanation: '-request: طلب التذاكر القابلة للكسر',
        },
      ],
      tags: ['kerberos', 'ad', 'tgs'],
      mitreId: 'T1558.003',
      mitreIds: ['T1558.003', 'T1558'],
      detection: 'Event ID 4769 with RC4 encryption (0x17).',
      mitigation: 'Use gMSA or 25+ char service passwords with AES.',
      sources: ['https://attack.mitre.org/techniques/T1558/003/'],
      lastVerified: '2026-03-01',
      verificationStatus: 'official',
    };

    const res = sanitizeAiResult(raw, 'GetUserSPNs');
    expect(res.category).toBe('active_directory');
    expect(res.phase).toBe('Credential Access');
    expect(res.tool).toBe('Impacket');
    expect(res.mitreIds).toEqual(['T1558.003', 'T1558']);
    expect(res.detection).toContain('4769');
    expect(res.sources).toEqual(['https://attack.mitre.org/techniques/T1558/003/']);
    expect(res.verificationStatus).toBe('official');
  });

  it('falls back safely when AI returns invalid enums, missing commands, or missing fields', () => {
    const raw = {
      category: 'invalid_category',
      phase: 'Not A Phase',
      difficulty: 'Extreme',
      targetOS: 'Solaris',
      commands: [],
      verificationStatus: 'unknown',
    };

    const res = sanitizeAiResult(raw, 'raw fallback input note');
    expect(res.category).toBe('recon');
    expect(res.phase).toBe('Reconnaissance');
    expect(res.difficulty).toBe('Intermediate');
    expect(res.targetOS).toBe('Cross-Platform');
    expect(res.commands.length).toBe(1);
    expect(res.verificationStatus).toBe('reviewed');
    expect(res.description).toBe('raw fallback input note');
  });
});
