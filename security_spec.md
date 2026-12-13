# Cyber0information Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}/...` belongs exclusively to the authenticated, email-verified user whose `request.auth.uid == userId`. Cross-user reads, writes, or queries are strictly denied (`PERMISSION_DENIED`).
2. **PII Isolation**: User PII (`email`, `displayName`, `photoURL`) is isolated in `/users/{userId}/private/account`, separated from workspace preferences and technique collections, and is readable/writable strictly by the verified owner matching `request.auth.token.email`.
3. **Immutable Ownership & Timestamps**: `ownerId`/`uid` and `createdAt` cannot be modified after creation. Both `createdAt` (on create) and `updatedAt` (on create & update) must strictly equal `request.time`.
4. **Volumetric & Schema Bounds**: Every document enforces `keys().hasAll(...)` + `keys().hasOnly(...)` on creation and strict `diff().affectedKeys().hasOnly(...)` on updates, with string `.size()` and array `.size()` caps to prevent 1MB exhaustion and shadow-field injection.
5. **Path ID Hardening**: All variable path IDs (`{userId}`, `{entryId}`, `{profileId}`, `{collectionId}`, `{playbookId}`) must satisfy `^[a-zA-Z0-9_\-]+$` and length `1..128` on single-document operations (`get`, `create`, `update`, `delete`).
6. **Zero Secret Persistence**: OpenRouter API keys are never written to Firestore and remain strictly client-side (`localStorage` / `sessionStorage`).

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Reading or writing `/users/{uid}/entries/{entryId}` with `request.auth == null`.
2. **Unverified Email Bypass**: Authenticated write with `request.auth.token.email_verified == false`.
3. **Cross-Tenant Read/List**: User A (`uid_A`) attempting `get` or `list` on `/users/{uid_B}/entries`.
4. **Identity Spoofing on Create**: User A creating `/users/{uid_A}/entries/e1` with `ownerId: "uid_B"`.
5. **Shadow / Ghost Field Injection**: Creating an entry containing an undocumented field like `isAdmin: true` or `shadowBypass: 1`.
6. **ID Poisoning**: Creating `/users/{uid_A}/entries/` with an invalid ID containing slashes/spaces or > 128 characters.
7. **Timestamp Forgery**: Creating or updating a document with a backdated client timestamp instead of `serverTimestamp()` (`request.time`).
8. **Immutable Field Mutation (Update Gap)**: Updating `ownerId` or `createdAt` or `id` on an existing entry.
9. **Value Poisoning on Allowed Key**: Updating `title` with a boolean (`true`) or an oversized string (`> 300` chars) or `description` (`> 8000` chars).
10. **Array Exhaustion (Denial of Wallet)**: Writing `tags` with `> 30` items, `commands` with `> 50` items, or `favorites` with `> 500` items.
11. **PII Spoofing in Private Account**: Creating `/users/{uid_A}/private/account` with an `email` not matching `request.auth.token.email`.
12. **Catch-All Probe**: Reading or writing any unmodeled root path (e.g., `/admins/me`, `/test/connection`, `/entries/public`).

## 3. CEL List Validation Constraint & Tombstones
- **CEL Loop Limitation**: Firestore Security Rules (CEL) do not support unbounded `for`/`all()` iteration over arbitrary-length lists. Therefore, `isValidStringList`, `isValidCommandList`, and `isValidPlaybookStepList` validate total list `.size()` bounds plus explicit element-level schema checks across indices `0..4` (`list[0]` through `list[4]`), while client serialization (`src/services/firestoreSync.ts`) clamps and sanitizes 100% of elements at every index before issuing any Firestore write.
- **Deletion Tombstones**: `/users/{userId}/workspace/state` supports optional `deletedCustomIds` (bounded string list max 500 items) to prevent deleted custom entries from being resurrected during cross-device merges.

