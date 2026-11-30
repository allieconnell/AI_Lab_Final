import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AppView,
  CommuteStyle,
  CreditBand,
  DMVAreaId,
  HomeRating,
  IncomeBand,
  LocationRequirement,
  PriorityTag,
  RankItemId,
  SavingsBand,
  StructurePreference,
  SurveyAnswers,
} from '../types/homebuying';
import { DEFAULT_SURVEY_ANSWERS } from '../data/dmvData';

export interface CloudSavedState {
  answers: SurveyAnswers;
  step: number;
  hasCompletedSurvey: boolean;
  hasVisitedSearchKit: boolean;
  hasVisitedAssistance: boolean;
  hasVisitedQuiz: boolean;
  hasVisitedGuides: boolean;
  ratings: HomeRating[];
  view: AppView;
}

const ALLOWED_VIEWS: AppView[] = [
  'welcome',
  'survey',
  'explore',
  'search-kit',
  'assistance-finance',
  'neighborhood-quiz',
  'guides',
];

const ALLOWED_AREAS: DMVAreaId[] = [
  'dc',
  'montgomery_md',
  'pg_md',
  'arlington_alexandria_va',
  'fairfax_reston_va',
];

const ALLOWED_LOCATION_REQS: LocationRequirement[] = ['open_dmv', 'must_live'];

const ALLOWED_INCOME_BANDS: IncomeBand[] = [
  'under_95k',
  '95k_135k',
  '135k_185k',
  '185k_250k',
  'over_250k',
];

const ALLOWED_SAVINGS_BANDS: SavingsBand[] = [
  'under_15k',
  '15k_35k',
  '35k_70k',
  '70k_120k',
  'over_120k',
];

const ALLOWED_CREDIT_BANDS: CreditBand[] = ['580_639', '640_679', '680_739', '740_plus'];

const ALLOWED_COMMUTE_STYLES: CommuteStyle[] = [
  'metro_walkable',
  'hybrid_metro_parking',
  'suburban_driveway',
];

const ALLOWED_STRUCTURES: StructurePreference[] = [
  'condo_coop',
  'townhouse_rowhouse',
  'detached_single',
  'open_exploring',
];

const ALLOWED_PRIORITIES: PriorityTag[] = [
  'historic_brick',
  'private_yard',
  'basement_income',
  'modern_movein',
  'low_no_hoa',
  'garage_parking',
];

const ALLOWED_RANK_ITEMS: RankItemId[] = [
  'walkable_metro',
  'historic_brick',
  'private_yard',
  'modern_movein',
  'low_no_hoa',
  'basement_garage',
];

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function sanitizeListingIds(ids: string[]): string[] {
  const unique: string[] = [];
  for (const id of ids) {
    if (typeof id !== 'string') continue;
    const trimmed = id.trim().slice(0, 64);
    if (trimmed.length >= 1 && !unique.includes(trimmed)) {
      unique.push(trimmed);
    }
    if (unique.length >= 30) break;
  }
  return unique;
}

function buildSanitizedProgressFields(email: string, state: CloudSavedState) {
  const safeEmail = email.trim().slice(0, 254);
  if (!EMAIL_PATTERN.test(safeEmail)) {
    throw new Error('A valid email address is required to save progress.');
  }

  const safeView: AppView = ALLOWED_VIEWS.includes(state.view) ? state.view : 'welcome';
  const safeSurveyStep = Math.min(10, Math.max(1, Math.round(Number(state.step) || 1)));
  const safeBudget = Math.min(
    15000,
    Math.max(1000, Math.round(Number(state.answers.monthlyBudget) || 3500))
  );
  const safeMinBedrooms =
    state.answers.minBedrooms === null
      ? 0
      : Math.min(6, Math.max(0, Math.round(Number(state.answers.minBedrooms) || 0)));

  const safeAreas = Array.from(
    new Set(state.answers.areas.filter((a) => ALLOWED_AREAS.includes(a)))
  ).slice(0, 5);

  const safePriorities = Array.from(
    new Set(state.answers.priorities.filter((p) => ALLOWED_PRIORITIES.includes(p)))
  ).slice(0, 6);

  const safePriorityRanking = Array.from(
    new Set(state.answers.priorityRanking.filter((r) => ALLOWED_RANK_ITEMS.includes(r)))
  ).slice(0, 6);

  const likedIds = sanitizeListingIds(
    state.ratings.filter((r) => r.decision === 'like').map((r) => r.listingId)
  );
  const passedIds = sanitizeListingIds(
    state.ratings.filter((r) => r.decision === 'pass').map((r) => r.listingId)
  );

  return {
    email: safeEmail,
    view: safeView,
    surveyStep: safeSurveyStep,
    hasCompletedSurvey: Boolean(state.hasCompletedSurvey),
    hasVisitedSearchKit: Boolean(state.hasVisitedSearchKit),
    hasVisitedAssistance: Boolean(state.hasVisitedAssistance),
    hasVisitedQuiz: Boolean(state.hasVisitedQuiz),
    hasVisitedGuides: Boolean(state.hasVisitedGuides),
    locationRequirement:
      state.answers.locationRequirement &&
      ALLOWED_LOCATION_REQS.includes(state.answers.locationRequirement)
        ? state.answers.locationRequirement
        : 'unset',
    areas: safeAreas,
    isFirstTimeBuyer:
      state.answers.isFirstTimeBuyer === true
        ? 'yes'
        : state.answers.isFirstTimeBuyer === false
          ? 'no'
          : 'unset',
    monthlyBudget: safeBudget,
    incomeBand:
      state.answers.incomeBand && ALLOWED_INCOME_BANDS.includes(state.answers.incomeBand)
        ? state.answers.incomeBand
        : 'unset',
    savingsBand:
      state.answers.savingsBand && ALLOWED_SAVINGS_BANDS.includes(state.answers.savingsBand)
        ? state.answers.savingsBand
        : 'unset',
    creditBand:
      state.answers.creditBand && ALLOWED_CREDIT_BANDS.includes(state.answers.creditBand)
        ? state.answers.creditBand
        : 'unset',
    minBedrooms: safeMinBedrooms,
    commuteStyle:
      state.answers.commuteStyle && ALLOWED_COMMUTE_STYLES.includes(state.answers.commuteStyle)
        ? state.answers.commuteStyle
        : 'unset',
    structurePreference:
      state.answers.structurePreference &&
      ALLOWED_STRUCTURES.includes(state.answers.structurePreference)
        ? state.answers.structurePreference
        : 'unset',
    priorities: safePriorities,
    priorityRanking: safePriorityRanking,
    likedIds,
    passedIds,
  };
}

export async function loadCloudProgress(userId: string): Promise<CloudSavedState | null> {
  if (!ID_PATTERN.test(userId)) {
    return null;
  }
  const docPath = `userProgress/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'userProgress', userId));
    if (!snap.exists()) return null;
    const data = snap.data();

    const likedIds = Array.isArray(data.likedIds)
      ? data.likedIds.filter((id): id is string => typeof id === 'string')
      : [];
    const passedIds = Array.isArray(data.passedIds)
      ? data.passedIds.filter((id): id is string => typeof id === 'string')
      : [];

    const baseTime = Date.now();
    const ratings: HomeRating[] = [
      ...likedIds.map((listingId, idx) => ({
        listingId,
        decision: 'like' as const,
        timestamp: baseTime + idx,
      })),
      ...passedIds.map((listingId, idx) => ({
        listingId,
        decision: 'pass' as const,
        timestamp: baseTime + likedIds.length + idx,
      })),
    ];

    const answers: SurveyAnswers = {
      locationRequirement: ALLOWED_LOCATION_REQS.includes(
        data.locationRequirement as LocationRequirement
      )
        ? (data.locationRequirement as LocationRequirement)
        : null,
      areas: Array.isArray(data.areas)
        ? data.areas.filter((a): a is DMVAreaId => ALLOWED_AREAS.includes(a as DMVAreaId))
        : DEFAULT_SURVEY_ANSWERS.areas,
      isFirstTimeBuyer:
        data.isFirstTimeBuyer === 'yes'
          ? true
          : data.isFirstTimeBuyer === 'no'
            ? false
            : null,
      monthlyBudget:
        typeof data.monthlyBudget === 'number' &&
        data.monthlyBudget >= 1000 &&
        data.monthlyBudget <= 15000
          ? data.monthlyBudget
          : DEFAULT_SURVEY_ANSWERS.monthlyBudget,
      incomeBand: ALLOWED_INCOME_BANDS.includes(data.incomeBand as IncomeBand)
        ? (data.incomeBand as IncomeBand)
        : null,
      savingsBand: ALLOWED_SAVINGS_BANDS.includes(data.savingsBand as SavingsBand)
        ? (data.savingsBand as SavingsBand)
        : null,
      creditBand: ALLOWED_CREDIT_BANDS.includes(data.creditBand as CreditBand)
        ? (data.creditBand as CreditBand)
        : null,
      minBedrooms:
        typeof data.minBedrooms === 'number' && data.minBedrooms >= 1 && data.minBedrooms <= 6
          ? data.minBedrooms
          : null,
      commuteStyle: ALLOWED_COMMUTE_STYLES.includes(data.commuteStyle as CommuteStyle)
        ? (data.commuteStyle as CommuteStyle)
        : null,
      structurePreference: ALLOWED_STRUCTURES.includes(
        data.structurePreference as StructurePreference
      )
        ? (data.structurePreference as StructurePreference)
        : null,
      priorities: Array.isArray(data.priorities)
        ? data.priorities.filter((p): p is PriorityTag =>
            ALLOWED_PRIORITIES.includes(p as PriorityTag)
          )
        : DEFAULT_SURVEY_ANSWERS.priorities,
      priorityRanking:
        Array.isArray(data.priorityRanking) && data.priorityRanking.length > 0
          ? data.priorityRanking.filter((r): r is RankItemId =>
              ALLOWED_RANK_ITEMS.includes(r as RankItemId)
            )
          : DEFAULT_SURVEY_ANSWERS.priorityRanking,
    };

    return {
      answers,
      step:
        typeof data.surveyStep === 'number' && data.surveyStep >= 1 && data.surveyStep <= 10
          ? data.surveyStep
          : 1,
      hasCompletedSurvey: Boolean(data.hasCompletedSurvey),
      hasVisitedSearchKit: Boolean(data.hasVisitedSearchKit),
      hasVisitedAssistance: Boolean(data.hasVisitedAssistance),
      hasVisitedQuiz: Boolean(data.hasVisitedQuiz),
      hasVisitedGuides: Boolean(data.hasVisitedGuides),
      ratings,
      view: ALLOWED_VIEWS.includes(data.view as AppView) ? (data.view as AppView) : 'welcome',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveCloudProgress(
  userId: string,
  email: string,
  state: CloudSavedState,
  docExists: boolean
): Promise<void> {
  if (!ID_PATTERN.test(userId)) {
    throw new Error('Invalid user ID.');
  }
  const docPath = `userProgress/${userId}`;
  const ref = doc(db, 'userProgress', userId);
  const fields = buildSanitizedProgressFields(email, state);

  if (!docExists) {
    try {
      await setDoc(ref, {
        ownerId: userId,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  } else {
    try {
      await updateDoc(ref, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }
}

export async function deleteCloudProgress(userId: string): Promise<void> {
  if (!ID_PATTERN.test(userId)) return;
  const docPath = `userProgress/${userId}`;
  try {
    await deleteDoc(doc(db, 'userProgress', userId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
