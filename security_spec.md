# Firestore Security Specification — Your Home Buying Adventure

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: A `/userProgress/{userId}` document contains user PII (`email`) and private financial survey answers (`incomeBand`, `savingsBand`, `creditBand`, `monthlyBudget`). Only the authenticated, email-verified user whose `request.auth.uid == userId` may `get`, `create`, `update`, or `delete` their own document.
2. **No Cross-User Listing**: `allow list: if false;` on `/userProgress/{userId}`. No client may enumerate or query other users' progress documents.
3. **Email Verification Enforcement**: Every read and write operation requires `request.auth != null && request.auth.token.email_verified == true`.
4. **Immutable Ownership & Timestamps**: `ownerId` must always match `userId` and `request.auth.uid`. `createdAt` must equal `request.time` on create and remain strictly immutable on update. `updatedAt` must equal `request.time` on both create and update.
5. **Strict Schema & Volumetric Bounds**: All fields must match exact key allowlists (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update), strict enums, numeric ranges, and bounded array lengths (`areas <= 5`, `priorities <= 6`, `priorityRanking <= 6`, `likedIds <= 30`, `passedIds <= 30`).
6. **Path Variable Hardening**: Every single-document operation validates `isValidId(userId)` (`size() <= 128` and `^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read**: `get(/userProgress/user_1)` with `auth = null`.
2. **Unverified Email Write**: `create(/userProgress/user_1)` with `auth = { uid: 'user_1', token: { email_verified: false } }`.
3. **Cross-User PII Read**: `get(/userProgress/user_victim)` as `auth = { uid: 'user_attacker', token: { email_verified: true } }`.
4. **Collection Scraping (List)**: `list(/userProgress)` as any authenticated user.
5. **Identity Spoofing on Create**: `create(/userProgress/user_1)` with `{ ownerId: 'user_2', ... }` as `user_1`.
6. **Shadow Field Injection on Create**: `create(/userProgress/user_1)` including extra ghost field `isAdmin: true`.
7. **Shadow Update / Ghost Field**: `update(/userProgress/user_1)` adding `role: 'admin'`.
8. **Immortal Field Tampering**: `update(/userProgress/user_1)` modifying `createdAt` or `ownerId`.
9. **Client-Spoofed Timestamp**: `create` or `update` with `updatedAt` set to a past timestamp instead of `request.time`.
10. **Path ID Poisoning**: `create(/userProgress/<200-char-invalid-id!>)` with oversized or special-character document ID.
11. **Array Volumetric Overflow / Value Poisoning**: `update(/userProgress/user_1)` with `likedIds` containing 31+ items or non-string element `likedIds: [12345]`.
12. **Enum / Numeric Range Poisoning**: `update(/userProgress/user_1)` with `monthlyBudget: 99999999` or `view: 'malicious_view'` or invalid `areas: ['mars']`.
