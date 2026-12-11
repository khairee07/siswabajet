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

## 3. Phase 1 Debt & Lending Invariants
1. **Owner-Only Tenant Isolation**: Every `/users/{userId}/debts/{debtId}` and `/users/{userId}/debts/{debtId}/payments/{paymentId}` document belongs exclusively to `userId` (`ownerId == userId == request.auth.uid`), with immutable `ownerId` and `createdAt`.
2. **Immutable Financial Core on Update**: `direction`, `currency`, `principalAmount`, `feeAmount`, `totalAmount`, `createdDateKey`, and `monthKey` cannot be altered after creation.
3. **Zero-Drift Balance Conservation**: On uncancelled debts, `paidAmount + remainingAmount == totalAmount`, `0 <= paidAmount <= totalAmount`, and initial `create` must start at `paidAmount == 0`, `paymentCount == 0`, and `status == 'active'`.
4. **Atomic Payment & Reversal Integrity (`get` + `getAfter`)**:
   - Creating a `/payments/{paymentId}` document requires parent `/debts/{debtId}` to be in `'active'` or `'partially_paid'`, have `remainingAmount >= payment.amount`, and atomically update the parent debt's `paidAmount` (+`payment.amount`) and `paymentCount` (+1) in the same transaction/batch.
   - Voiding a payment (`posted -> voided`) requires atomically subtracting `payment.amount` from the parent debt's `paidAmount` and decrementing `paymentCount` by 1.
5. **Terminal State Locking**: Cancelled debts (`status == 'cancelled'`) reject all updates and payments; settled debts (`status == 'settled'`) reject new payments; voided payments (`status == 'voided'`) cannot be un-voided or modified.

## 4. Debt & Lending Adversarial Cases (Expected: PERMISSION_DENIED)
19. **Overpayment Creation**: `uid1` creating `/users/uid1/debts/d1/payments/p1` with `amount > parent.remainingAmount`.
20. **Standalone Payment Without Parent Balance Update**: `uid1` creating `/payments/p1` outside an atomic transaction updating parent `/debts/d1`.
21. **Payment Against Settled or Cancelled Debt**: `uid1` creating `/payments/p1` on a debt with `status == 'settled'` or `'cancelled'`.
22. **Financial Tampering via Metadata Update**: `uid1` updating `principalAmount` or `totalAmount` on an existing debt.
23. **Double-Void Reversal**: `uid1` updating a payment whose `existing().status == 'voided'`.
24. **Cancel Debt With Posted Payments**: `uid1` setting `status: 'cancelled'` on a debt with `paymentCount > 0`.

## 5. Phase 2 Semester & Academic Reminder Invariants
1. **Owner-Only Subcollections**: `/users/{userId}/semesters/{semesterId}` and `/users/{userId}/reminders/{reminderId}` strictly enforce `ownerId == userId == request.auth.uid`, valid IDs, `createdAt == request.time` on creation, immutable `ownerId`/`createdAt`, and `existsAfter(/users/{userId})`.
2. **Bounded Preferences & Dates**: `budgetAlertThresholdPct` must be an integer `50..99`; `weeklyBudgetTarget` is `0..100000`; `SemesterPlan.endDateKey >= startDateKey`; `AcademicReminder.category` is strictly enumerated (`tuition`, `hostel`, `registration`, `bill`, `book`, `other`).
3. **Expense Notes Bounds**: Optional `notes` on expenses is limited to `<= 300` characters.
