/**
 * Payload-First Security Test Specification Runner (Pure TypeScript Invariant Verifier)
 * Validates that the Dirty Dozen adversarial payloads violate the ruleset invariants.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  actorUid: string | null;
  actorEmailVerified: boolean;
  isAdmin: boolean;
  payload: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow Admin Creation',
    collection: 'users',
    operation: 'create',
    actorUid: 'user_1',
    actorEmailVerified: true,
    isAdmin: false,
    payload: { uid: 'user_1', fullName: 'Attacker', email: 'a@test.com', role: 'admin', status: 'active' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-Approval on Submit',
    collection: 'websites',
    operation: 'create',
    actorUid: 'user_1',
    actorEmailVerified: true,
    isAdmin: false,
    payload: { ownerId: 'user_1', status: 'approved', featured: true, websiteUrl: 'https://example.com' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Owner Spoofing',
    collection: 'websites',
    operation: 'create',
    actorUid: 'user_1',
    actorEmailVerified: true,
    isAdmin: false,
    payload: { ownerId: 'user_2', status: 'pending', websiteUrl: 'https://example.com' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Ghost Field Shadow Update',
    collection: 'websites',
    operation: 'update',
    actorUid: 'user_1',
    actorEmailVerified: true,
    isAdmin: false,
    payload: { websiteName: 'Valid Name', shadowFlag: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Non-Admin Approval Bypass',
    collection: 'websites',
    operation: 'update',
    actorUid: 'user_1',
    actorEmailVerified: true,
    isAdmin: false,
    payload: { status: 'approved', featured: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unverified Admin Email Spoof',
    collection: 'users',
    operation: 'list',
    actorUid: 'spoof_uid',
    actorEmailVerified: false,
    isAdmin: false,
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'PII Blanket Read on Users',
    collection: 'users',
    operation: 'get',
    actorUid: 'user_1',
    actorEmailVerified: true,
    isAdmin: false,
    payload: { targetUid: 'user_2' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Private Contact Email Leak',
    collection: 'websites/site_1/private/meta',
    operation: 'get',
    actorUid: 'user_2',
    actorEmailVerified: true,
    isAdmin: false,
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Path Variable ID Poisoning',
    collection: 'websites',
    operation: 'create',
    actorUid: 'user_1',
    actorEmailVerified: true,
    isAdmin: false,
    payload: { id: 'bad$id!with/invalid*chars', ownerId: 'user_1', status: 'pending' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'URL Scheme Injection',
    collection: 'websites',
    operation: 'create',
    actorUid: 'user_1',
    actorEmailVerified: true,
    isAdmin: false,
    payload: { ownerId: 'user_1', websiteUrl: 'javascript:alert(1)', status: 'pending' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Backdated Timestamp Spoofing',
    collection: 'websites',
    operation: 'create',
    actorUid: 'user_1',
    actorEmailVerified: true,
    isAdmin: false,
    payload: { ownerId: 'user_1', createdAt: '2020-01-01T00:00:00Z', status: 'pending' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket Query Scraping on Reports',
    collection: 'reports',
    operation: 'list',
    actorUid: 'user_1',
    actorEmailVerified: true,
    isAdmin: false,
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
  },
];
