import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

/**
 * Phase 0 Rules & Blueprint Verification Suite
 * Validates firestore.rules against the Eight Pillars and verifies Dirty Dozen
 * invariants & Validation Synchronicity with firebase-blueprint.json.
 */
describe('Firestore Security Rules & Blueprint Invariants', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
  const rulesContent = fs.readFileSync(rulesPath, 'utf-8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf-8'));

  it('enforces rules_version 2 and default-deny catch-all at top of match block', () => {
    expect(rulesContent).toContain("rules_version = '2';");
    const matchIndex = rulesContent.indexOf('match /databases/{database}/documents');
    const denyAllIndex = rulesContent.indexOf('match /{document=**}');
    expect(matchIndex).toBeGreaterThan(-1);
    expect(denyAllIndex).toBeGreaterThan(matchIndex);
    expect(rulesContent).toContain('allow read, write: if false;');
  });

  it('covers every collection defined in firebase-blueprint.json', () => {
    const paths = Object.keys(blueprint.firestore || {});
    expect(paths.length).toBe(6);

    expect(rulesContent).toContain('match /users/{userId}/private/account');
    expect(rulesContent).toContain('match /users/{userId}/workspace/state');
    expect(rulesContent).toContain('match /users/{userId}/entries/{entryId}');
    expect(rulesContent).toContain('match /users/{userId}/profiles/{profileId}');
    expect(rulesContent).toContain('match /users/{userId}/collections/{collectionId}');
    expect(rulesContent).toContain('match /users/{userId}/playbooks/{playbookId}');
  });

  it('enforces Dirty Dozen defenses: verified email, owner list query check, immutable fields, and request.time', () => {
    // 1 & 2: Auth + email_verified gate
    expect(rulesContent).toContain('request.auth.token.email_verified == true');
    // 3 & 8: List queries explicitly check resource.data / existing().ownerId == request.auth.uid (no blanket reads)
    expect(rulesContent).not.toMatch(/allow\s+(read|list)\s*:\s*if\s+isSignedIn\(\)\s*;/);
    expect(rulesContent).toContain('existing().ownerId == request.auth.uid');
    // 4 & 5: Strict keys hasAll + hasOnly
    expect(rulesContent).toContain('data.keys().hasAll(');
    expect(rulesContent).toContain('data.keys().hasOnly(');
    // 6: Path ID hardening regex & length cap
    expect(rulesContent).toContain("id.matches('^[a-zA-Z0-9_\\\\-]+$')");
    expect(rulesContent).toContain('id.size() <= 128');
    // 7 & 8: Temporal integrity & immutability
    expect(rulesContent).toContain('incoming().createdAt == request.time');
    expect(rulesContent).toContain('incoming().updatedAt == request.time');
    expect(rulesContent).toContain('incoming().createdAt == existing().createdAt');
    expect(rulesContent).toContain('incoming().ownerId == existing().ownerId');
    // 9: Action-based update with affectedKeys().hasOnly(...) and wrapped by isValid*
    expect(rulesContent).toContain('incoming().diff(existing()).affectedKeys().hasOnly(');
    // 10 & 11: PII isolation and email verification
    expect(rulesContent).toContain('data.email == request.auth.token.email');
  });

  it('maintains Validation Synchronicity between firebase-blueprint.json maxLength limits and firestore.rules', () => {
    const entryProps = blueprint.entities.CyberEntryDoc.properties;
    expect(rulesContent).toContain(`data.title.size() <= ${entryProps.title.maxLength}`);
    expect(rulesContent).toContain(`data.tool.size() <= ${entryProps.tool.maxLength}`);
    expect(rulesContent).toContain(`data.description.size() <= ${entryProps.description.maxLength}`);
    expect(rulesContent).toContain(`isOptStr(data, 'notes', ${entryProps.notes.maxLength})`);
    expect(rulesContent).toContain(`isOptStr(data, 'detection', ${entryProps.detection.maxLength})`);
    expect(rulesContent).toContain(`isOptStr(data, 'mitigation', ${entryProps.mitigation.maxLength})`);

    const profileProps = blueprint.entities.LabProfileDoc.properties;
    expect(rulesContent).toContain(`data.name.size() <= ${profileProps.name.maxLength}`);
    expect(rulesContent).toContain(`data.wordlistPath.size() <= ${profileProps.wordlistPath.maxLength}`);
  });
});
