# Security Specification — NeuroGrid Recovery

## 1. Data Invariants

* Every document under `/users/{userId}` and its subcollections (`quests`, `dailyLogs`, `systems`) is strictly owned by `userId`. Only `request.auth.uid == userId` with `request.auth.token.email_verified == true` may read or write it.
* `UserProfile.uid` and subcollection `ownerId` fields must match the authenticated user's UID on `create` and remain immutable on `update`.
* `createdAt` is immutable and must equal `request.time` on `create`. `updatedAt` must equal `request.time` on both `create` and `update`.
* Every string field is bounded by explicit `.size()` limits matching `firebase-blueprint.json` (`title <= 120`, `notes <= 400`, `reflection <= 600`, `triggerCue <= 160`).
* Every array (`steps`, `completedStepIndices`, `foundations`, `checklist`) is bounded by `<= 8` or `<= 10` items and type-checked on its elements when non-empty.
* Path variables (`userId`, `questId`, `dateId`, `systemId`) must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars). `dateId` must additionally match `^[0-9]{4}-[0-9]{2}-[0-9]{2}$` and equal `data.date`.
* `allow list` rules explicitly enforce `resource.data.ownerId == request.auth.uid` and never use `get()` or `exists()` inside list queries.
* Shadow fields are rejected via `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Cross-User Profile Read/Write**: User B (`uid_b`) attempts to `get` or `update` `/users/uid_a`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/users/uid_a`. Expected: `PERMISSION_DENIED`.
3. **UID Spoofing on Create**: User A creates `/users/uid_a/quests/q1` with `ownerId: "uid_b"`. Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection on Create**: User A creates `/users/uid_a` with an extra `isAdmin: true` field. Expected: `PERMISSION_DENIED`.
5. **Shadow Update Injection**: User A updates `/users/uid_a` including an unauthorized key `role: "admin"`. Expected: `PERMISSION_DENIED`.
6. **Client-Forged Timestamp**: User A creates a quest with `createdAt` set to a past timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
7. **Immutable Field Mutation**: User A updates `/users/uid_a/quests/q1` and changes `ownerId` or `createdAt`. Expected: `PERMISSION_DENIED`.
8. **ID Poisoning**: User A attempts to create `/users/uid_a/quests/bad$id..slash` or a 500-char ID. Expected: `PERMISSION_DENIED`.
9. **Oversized String Exhaustion**: User A creates a quest with a 5,000-char `title` or `notes`. Expected: `PERMISSION_DENIED`.
10. **Unbounded Array Abuse**: User A creates a quest with 25 `steps` (exceeding max 8). Expected: `PERMISSION_DENIED`.
11. **Invalid Enum Value**: User A updates `capacityMode` to `"godmode"` or `sector` to `"combat"`. Expected: `PERMISSION_DENIED`.
12. **Out-of-Range Numeric / Negative XP**: User A updates `xp` to `-500` or `clarityRating` to `99`. Expected: `PERMISSION_DENIED`.
