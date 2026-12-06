# SiswaBajet Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership & Email Verification**: Every document under `/users/{userId}` and its subcollections belongs exclusively to `userId` (`ownerId == userId == request.auth.uid`), and writes/reads require `request.auth.token.email_verified == true`.
2. **PII Isolation**: Student email is stored separately in `/users/{userId}/private/{docId}` and never exposed to any other user.
3. **Master Gate Relational Integrity**:
   - Subcollection writes under `/users/{userId}/groups/{groupId}/members/{memberId}` verify the parent `/users/{userId}/groups/{groupId}` exists via `exists()` (or `existsAfter()` when seeding in an atomic batch).
   - Settlements under `/users/{userId}/settlements/{settlementId}` verify the referenced `groupId` exists under `/users/{userId}/groups/{groupId}`.
4. **Terminal State Locking**: Once a `GroupSettlement` reaches `status == 'settled'`, no subsequent updates are allowed.
5. **Temporal Integrity & Immortality**: `createdAt == request.time` on creation, `createdAt` and `ownerId` are immutable on update, and `updatedAt == request.time` on both create and update.
6. **Strict Keys & Bounds**: Every string field enforces `.size() <= max`, every number enforces realistic bounds, and every create/update checks exact allowed keys.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: `request.auth == null` reading `/users/uid1/expenses/exp1`.
2. **Cross-Tenant Read**: `uid2` attempting to read `/users/uid1/private/info`.
3. **Unverified Email Write**: `uid1` with `email_verified: false` creating `/users/uid1/expenses/exp1`.
4. **Identity Spoofing on Create**: `uid1` creating `/users/uid1/expenses/exp1` with `ownerId: "uid2"`.
5. **Shadow / Ghost Field Injection**: `uid1` creating `/users/uid1` with extra field `isAdmin: true`.
6. **ID Poisoning**: `uid1` creating `/users/uid1/expenses/bad$id..with..slashes` or >128 chars.
7. **Client Timestamp Spoofing**: `uid1` creating an expense with `createdAt` in the past instead of `request.time`.
8. **Immutable Field Mutation**: `uid1` updating `/users/uid1/expenses/exp1` and altering `createdAt` or `ownerId`.
9. **Orphaned Group Member**: `uid1` creating `/users/uid1/groups/nonexistent/members/m1` where parent group does not exist.
10. **Orphaned Settlement**: `uid1` creating `/users/uid1/settlements/s1` referencing a nonexistent `groupId`.
11. **Terminal State Bypass**: `uid1` updating a settlement whose `existing().status == 'settled'` back to `'action_needed'`.
12. **Resource Exhaustion (1MB String)**: `uid1` writing a 2,000-character `description` on an expense (`> 120` chars).
