/**
 * Payload-First Security TDD specification for /userProgress/{userId}.
 * Verifies that all "Dirty Dozen" adversarial payloads are denied by firestore.rules.
 *
 * Run against Firebase Emulator Suite when testing locally:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

const VALID_BASE_PAYLOAD = {
  ownerId: 'user_alice',
  email: 'alice@example.com',
  view: 'survey',
  surveyStep: 3,
  hasCompletedSurvey: false,
  hasVisitedSearchKit: false,
  hasVisitedAssistance: false,
  hasVisitedQuiz: false,
  hasVisitedGuides: false,
  areas: ['dc', 'montgomery_md'],
  isFirstTimeBuyer: 'yes',
  monthlyBudget: 3500,
  incomeBand: '135k_185k',
  savingsBand: '35k_70k',
  creditBand: '680_739',
  minBedrooms: 3,
  commuteStyle: 'hybrid_metro_parking',
  structurePreference: 'open_exploring',
  priorities: ['historic_brick', 'low_no_hoa'],
  priorityRanking: [
    'walkable_metro',
    'historic_brick',
    'low_no_hoa',
    'private_yard',
    'basement_garage',
    'modern_movein',
  ],
  likedIds: ['DMV-DC-001'],
  passedIds: [],
};

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read of private progress',
    operation: 'get',
    path: '/userProgress/user_alice',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email user attempting write',
    operation: 'create',
    path: '/userProgress/user_alice',
    auth: { uid: 'user_alice', email: 'alice@example.com', email_verified: false },
    payload: VALID_BASE_PAYLOAD,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user PII read by another verified user',
    operation: 'get',
    path: '/userProgress/user_alice',
    auth: { uid: 'user_mallory', email: 'mallory@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Collection listing / user enumeration',
    operation: 'list',
    path: '/userProgress',
    auth: { uid: 'user_alice', email: 'alice@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity spoofing via mismatched ownerId on create',
    operation: 'create',
    path: '/userProgress/user_alice',
    auth: { uid: 'user_alice', email: 'alice@example.com', email_verified: true },
    payload: { ...VALID_BASE_PAYLOAD, ownerId: 'user_bob' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow field injection on create (isAdmin)',
    operation: 'create',
    path: '/userProgress/user_alice',
    auth: { uid: 'user_alice', email: 'alice@example.com', email_verified: true },
    payload: { ...VALID_BASE_PAYLOAD, isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow update adding ghost role field',
    operation: 'update',
    path: '/userProgress/user_alice',
    auth: { uid: 'user_alice', email: 'alice@example.com', email_verified: true },
    payload: { role: 'superadmin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immortal field tampering on createdAt / ownerId',
    operation: 'update',
    path: '/userProgress/user_alice',
    auth: { uid: 'user_alice', email: 'alice@example.com', email_verified: true },
    payload: { ownerId: 'user_bob', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-spoofed updatedAt timestamp',
    operation: 'update',
    path: '/userProgress/user_alice',
    auth: { uid: 'user_alice', email: 'alice@example.com', email_verified: true },
    payload: { surveyStep: 4, updatedAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Path ID poisoning with oversized/invalid characters',
    operation: 'create',
    path: `/userProgress/${'a'.repeat(150)}!@#`,
    auth: { uid: `${'a'.repeat(150)}!@#`, email: 'a@example.com', email_verified: true },
    payload: VALID_BASE_PAYLOAD,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Array volumetric overflow and type poisoning on likedIds',
    operation: 'update',
    path: '/userProgress/user_alice',
    auth: { uid: 'user_alice', email: 'alice@example.com', email_verified: true },
    payload: { likedIds: Array.from({ length: 35 }, (_, i) => `ID-${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Enum and numeric range poisoning (budget + invalid area)',
    operation: 'update',
    path: '/userProgress/user_alice',
    auth: { uid: 'user_alice', email: 'alice@example.com', email_verified: true },
    payload: { monthlyBudget: 99999999, areas: ['invalid_state'] },
    expected: 'PERMISSION_DENIED',
  },
];
