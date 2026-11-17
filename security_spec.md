# Sada Optics & Acoustics — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every undefined document path is strictly denied (`allow read, write: if false`).
2. **Master Gate Isolation**: Every relational subcollection under `/workspaces/{workspaceId}` verifies membership against the parent `/workspaces/{workspaceId}` document (`isVerifiedAdminEmail()` or `ownerUid == request.auth.uid` or `request.auth.token.email in memberEmails`).
3. **Email Verification Mandate**: Unverified or anonymous tokens (`email_verified != true`) are unconditionally denied for all reads and writes.
4. **Immutable Ownership & Temporal Integrity**: `ownerUid` and `serverCreatedAt` cannot be forged on create (`serverCreatedAt == request.time`, `ownerUid == request.auth.uid` unless admin) and cannot be mutated on update (`serverUpdatedAt == request.time`).
5. **Strict Key Allowlists & Boundary Limits**: Every document create enforces `hasAll` + `hasOnly`, and every update enforces `affectedKeys().hasOnly(...)` + type & `.size()` limits to prevent shadow fields and resource exhaustion.
6. **PII Protection**: Customer (`customers`), exam (`exams`), and staff (`staff`) collections never allow blanket `isSignedIn()` list/get queries; `allow list` validates `isVerifiedAdminEmail()` or explicit `resource.data.ownerUid` / `resource.data.allowedEmails` membership without `get()` lookups.

## 2. "Dirty Dozen" Adversarial Payloads
1. Unauthenticated read/write to `/workspaces/sada-main/invoices/inv1`.
2. Authenticated but unverified email (`email_verified: false`) attempting write.
3. Non-member user (`intruder@evil.com`) attempting `get` or `list` on `/workspaces/sada-main/customers`.
4. Spoofed `ownerUid` on document creation (`ownerUid: "someone-else"`).
5. Client-forged timestamp on create (`serverCreatedAt: "2020-01-01T00:00:00Z"` instead of `request.time`).
6. Shadow field injection on create or update (`{ ..., isSuperAdmin: true }`).
7. Path ID poisoning (`invoiceId` > 128 chars or containing invalid symbols `$`, `/`, spaces).
8. Oversized string DoS (`title` > 200 chars or `name` > 120 chars).
9. Negative/non-numeric financial amount (`amountYER: "1000"` or negative `totalYER`).
10. Mutating immutable `serverCreatedAt` or `ownerUid` during `update`.
11. Unbounded `allowedEmails` array (> 25 entries) on document write.
12. Branch member attempting to delete the root `/workspaces/sada-main` workspace or escalate `memberEmails`.
