/**
 * Phase 0 Payload-First Security Test Suite (Firestore Rules Verification)
 * Verifies that all "Dirty Dozen" adversarial payloads fail under the Eight Pillars ruleset.
 * Run in Firebase Emulator Suite when testing locally with @firebase/rules-unit-testing.
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Unauthenticated read/write to invoices',
    auth: null,
    path: '/workspaces/sada-main/invoices/inv_1',
    operation: 'get',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 2,
    name: 'Unverified email write attempt',
    auth: { uid: 'u1', token: { email: 'mahboobmabrzy@gmail.com', email_verified: false } },
    path: '/workspaces/sada-main/expenses/exp_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 3,
    name: 'Unauthorized external email reading PII customers',
    auth: { uid: 'ext1', token: { email: 'intruder@gmail.com', email_verified: true } },
    path: '/workspaces/sada-main/customers/cust_1',
    operation: 'get',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 4,
    name: 'Spoofed ownerUid on workspace creation',
    auth: { uid: 'u2', token: { email: 'staff@sada.ye', email_verified: true } },
    path: '/workspaces/sada-main',
    operation: 'create',
    payload: { ownerUid: 'victim-uid', ownerEmail: 'staff@sada.ye', name: 'Fake' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 5,
    name: 'Client-forged serverCreatedAt timestamp',
    auth: { uid: 'admin', token: { email: 'mahboobmabrzy@gmail.com', email_verified: true } },
    path: '/workspaces/sada-main/expenses/exp_2',
    operation: 'create',
    payload: { serverCreatedAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 6,
    name: 'Shadow field injection (isSuperAdmin)',
    auth: { uid: 'admin', token: { email: 'mahboobmabrzy@gmail.com', email_verified: true } },
    path: '/workspaces/sada-main/branches/br_1',
    operation: 'create',
    payload: { id: 'br_1', isSuperAdmin: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 7,
    name: 'Invalid document ID characters / poisoning',
    auth: { uid: 'admin', token: { email: 'mahboobmabrzy@gmail.com', email_verified: true } },
    path: '/workspaces/sada-main/invoices/bad id with spaces$$',
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 8,
    name: 'Oversized string DoS on expense title (> 200 chars)',
    auth: { uid: 'admin', token: { email: 'mahboobmabrzy@gmail.com', email_verified: true } },
    path: '/workspaces/sada-main/expenses/exp_dos',
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 9,
    name: 'Invalid negative/non-number totalYER on invoice',
    auth: { uid: 'admin', token: { email: 'mahboobmabrzy@gmail.com', email_verified: true } },
    path: '/workspaces/sada-main/invoices/inv_neg',
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 10,
    name: 'Mutating immutable ownerUid on update',
    auth: { uid: 'staff1', token: { email: 'cashier@sada.ye', email_verified: true } },
    path: '/workspaces/sada-main/invoices/inv_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 11,
    name: 'Unbounded allowedEmails array (> 25)',
    auth: { uid: 'admin', token: { email: 'mahboobmabrzy@gmail.com', email_verified: true } },
    path: '/workspaces/sada-main/customers/cust_arr',
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 12,
    name: 'Non-admin branch member deleting root workspace',
    auth: { uid: 'staff1', token: { email: 'cashier@sada.ye', email_verified: true } },
    path: '/workspaces/sada-main',
    operation: 'delete',
    expected: 'PERMISSION_DENIED'
  }
];
