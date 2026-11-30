import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Cloud, Home, User as UserIcon } from 'lucide-react';
import { AssistanceFinanceView } from './components/AssistanceFinanceView';
import { AuthModal, CloudSyncState } from './components/AuthModal';
import { DMVGuidesView } from './components/DMVGuidesView';
import { ExploreDeck } from './components/ExploreDeck';
import { HomebuyingChatbot } from './components/HomebuyingChatbot';
import { NeighborhoodQuizView } from './components/NeighborhoodQuizView';
import { SearchKitView } from './components/SearchKitView';
import { SurveyFlow } from './components/SurveyFlow';
import { WelcomeView } from './components/WelcomeView';
import { DEFAULT_SURVEY_ANSWERS, loadDMVHomeBank } from './data/dmvData';
import { useFirebaseAuth } from './firebase';
import {
  CloudSavedState,
  deleteCloudProgress,
  loadCloudProgress,
  saveCloudProgress,
} from './services/progressService';
import { AppView, DMVAreaId, HomeCandidate, HomeRating, SurveyAnswers } from './types/homebuying';

const STORAGE_KEY = 'potomac_folio_state_v2';

interface PathStepMeta {
  id: AppView;
  stepNum: number;
  label: string;
  activeBg: string;
  activeBorder: string;
  completedBg: string;
  completedBorder: string;
  completedText: string;
  badgeFill: string;
  dotFill: string;
}

const PATH_STEPS: PathStepMeta[] = [
  {
    id: 'survey',
    stepNum: 1,
    label: 'First Step',
    activeBg: 'bg-[#CE4C6D]',
    activeBorder: 'border-[#CE4C6D]',
    completedBg: 'bg-[#CE4C6D]/14',
    completedBorder: 'border-[#CE4C6D]/55',
    completedText: 'text-[#9F2D4B]',
    badgeFill: 'bg-[#CE4C6D]',
    dotFill: 'bg-[#CE4C6D]',
  },
  {
    id: 'explore',
    stepNum: 2,
    label: 'Explore Options',
    activeBg: 'bg-[#217D8E]',
    activeBorder: 'border-[#217D8E]',
    completedBg: 'bg-[#31A0B3]/16',
    completedBorder: 'border-[#31A0B3]/60',
    completedText: 'text-[#186473]',
    badgeFill: 'bg-[#31A0B3]',
    dotFill: 'bg-[#31A0B3]',
  },
  {
    id: 'search-kit',
    stepNum: 3,
    label: 'Start Searching',
    activeBg: 'bg-[#196F65]',
    activeBorder: 'border-[#196F65]',
    completedBg: 'bg-[#269789]/15',
    completedBorder: 'border-[#269789]/55',
    completedText: 'text-[#155E56]',
    badgeFill: 'bg-[#269789]',
    dotFill: 'bg-[#269789]',
  },
  {
    id: 'assistance-finance',
    stepNum: 4,
    label: 'Investigate Assistance & Finance Options',
    activeBg: 'bg-[#3A2B6D]',
    activeBorder: 'border-[#3A2B6D]',
    completedBg: 'bg-[#3A2B6D]/12',
    completedBorder: 'border-[#3A2B6D]/45',
    completedText: 'text-[#3A2B6D]',
    badgeFill: 'bg-[#3A2B6D]',
    dotFill: 'bg-[#3A2B6D]',
  },
  {
    id: 'neighborhood-quiz',
    stepNum: 5,
    label: 'DMV Neighborhood Quiz',
    activeBg: 'bg-[#CE4C6D]',
    activeBorder: 'border-[#CE4C6D]',
    completedBg: 'bg-[#CE4C6D]/14',
    completedBorder: 'border-[#CE4C6D]/55',
    completedText: 'text-[#9F2D4B]',
    badgeFill: 'bg-[#CE4C6D]',
    dotFill: 'bg-[#CE4C6D]',
  },
  {
    id: 'guides',
    stepNum: 6,
    label: 'Guides & Tips',
    activeBg: 'bg-[#217D8E]',
    activeBorder: 'border-[#217D8E]',
    completedBg: 'bg-[#31A0B3]/16',
    completedBorder: 'border-[#31A0B3]/60',
    completedText: 'text-[#186473]',
    badgeFill: 'bg-[#31A0B3]',
    dotFill: 'bg-[#31A0B3]',
  },
];

interface SavedState {
  answers: SurveyAnswers;
  step: number;
  hasCompletedSurvey: boolean;
  hasVisitedSearchKit?: boolean;
  hasVisitedAssistance?: boolean;
  hasVisitedQuiz?: boolean;
  hasVisitedGuides?: boolean;
  ratings: HomeRating[];
  view: AppView;
}

function loadSavedState(): SavedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedState;
  } catch {
    return null;
  }
}

export default function App() {
  const initial = loadSavedState();
  const { user, authReady } = useFirebaseAuth();

  const [homes, setHomes] = useState<HomeCandidate[]>([]);
  const [loadingHomes, setLoadingHomes] = useState(true);
  const [answers, setAnswers] = useState<SurveyAnswers>({
    ...DEFAULT_SURVEY_ANSWERS,
    ...(initial?.answers || {}),
  });
  const [surveyStep, setSurveyStep] = useState<number>(initial?.step || 1);
  const [hasCompletedSurvey, setHasCompletedSurvey] = useState<boolean>(
    initial?.hasCompletedSurvey || false
  );
  const [hasVisitedSearchKit, setHasVisitedSearchKit] = useState<boolean>(
    initial?.hasVisitedSearchKit || false
  );
  const [hasVisitedAssistance, setHasVisitedAssistance] = useState<boolean>(
    initial?.hasVisitedAssistance || false
  );
  const [hasVisitedQuiz, setHasVisitedQuiz] = useState<boolean>(
    initial?.hasVisitedQuiz || false
  );
  const [hasVisitedGuides, setHasVisitedGuides] = useState<boolean>(
    initial?.hasVisitedGuides || false
  );
  const [ratings, setRatings] = useState<HomeRating[]>(initial?.ratings || []);
  const [view, setView] = useState<AppView>(initial?.view || 'welcome');

  // Auth modal & cloud sync state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [syncState, setSyncState] = useState<CloudSyncState>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const cloudHydratedRef = useRef<boolean>(false);
  const cloudDocExistsRef = useRef<boolean>(false);
  const skipNextAutoSaveRef = useRef<boolean>(false);

  const currentCloudPayload: CloudSavedState = {
    answers,
    step: surveyStep,
    hasCompletedSurvey,
    hasVisitedSearchKit,
    hasVisitedAssistance,
    hasVisitedQuiz,
    hasVisitedGuides,
    ratings,
    view,
  };
  const latestPayloadRef = useRef<CloudSavedState>(currentCloudPayload);
  latestPayloadRef.current = currentCloudPayload;

  useEffect(() => {
    let active = true;
    loadDMVHomeBank()
      .then((loaded) => {
        if (active) {
          setHomes(loaded);
          setLoadingHomes(false);
        }
      })
      .catch(() => {
        if (active) setLoadingHomes(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      const payload: SavedState = {
        answers,
        step: surveyStep,
        hasCompletedSurvey,
        hasVisitedSearchKit,
        hasVisitedAssistance,
        hasVisitedQuiz,
        hasVisitedGuides,
        ratings,
        view,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    answers,
    surveyStep,
    hasCompletedSurvey,
    hasVisitedSearchKit,
    hasVisitedAssistance,
    hasVisitedQuiz,
    hasVisitedGuides,
    ratings,
    view,
  ]);

  // Load saved progress from Firestore when a verified user signs in
  useEffect(() => {
    if (!authReady) return;
    if (!user || !user.emailVerified || !user.email) {
      cloudHydratedRef.current = false;
      cloudDocExistsRef.current = false;
      setSyncState('idle');
      setSyncError(null);
      return;
    }

    let cancelled = false;
    cloudHydratedRef.current = false;
    setSyncState('loading');
    setSyncError(null);

    loadCloudProgress(user.uid)
      .then(async (saved) => {
        if (cancelled) return;
        if (saved) {
          cloudDocExistsRef.current = true;
          skipNextAutoSaveRef.current = true;
          setAnswers({ ...DEFAULT_SURVEY_ANSWERS, ...saved.answers });
          setSurveyStep(saved.step);
          setHasCompletedSurvey(saved.hasCompletedSurvey);
          setHasVisitedSearchKit(saved.hasVisitedSearchKit);
          setHasVisitedAssistance(saved.hasVisitedAssistance);
          setHasVisitedQuiz(saved.hasVisitedQuiz);
          setHasVisitedGuides(saved.hasVisitedGuides);
          setRatings(saved.ratings);
          setView(saved.view);
          cloudHydratedRef.current = true;
          setSyncState('saved');
          setLastSavedAt(new Date());
        } else {
          // Brand-new account: persist current browser session right away
          await saveCloudProgress(user.uid, user.email as string, latestPayloadRef.current, false);
          if (cancelled) return;
          cloudDocExistsRef.current = true;
          cloudHydratedRef.current = true;
          setSyncState('saved');
          setLastSavedAt(new Date());
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Could not load saved progress:', err);
        setSyncState('error');
        setSyncError('Could not load cloud progress right now.');
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid, user?.emailVerified, user?.email]);

  // Debounced auto-save to Firestore whenever state changes for a verified user
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !user.email) return;
    if (!cloudHydratedRef.current) return;
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      setSyncState('saving');
      setSyncError(null);
      saveCloudProgress(
        user.uid,
        user.email as string,
        latestPayloadRef.current,
        cloudDocExistsRef.current
      )
        .then(() => {
          cloudDocExistsRef.current = true;
          setSyncState('saved');
          setLastSavedAt(new Date());
        })
        .catch((err) => {
          console.error('Auto-save failed:', err);
          setSyncState('error');
          setSyncError('Could not save progress right now.');
        });
    }, 850);

    return () => window.clearTimeout(timer);
  }, [
    authReady,
    user?.uid,
    user?.emailVerified,
    user?.email,
    answers,
    surveyStep,
    hasCompletedSurvey,
    hasVisitedSearchKit,
    hasVisitedAssistance,
    hasVisitedQuiz,
    hasVisitedGuides,
    ratings,
    view,
  ]);

  const handleManualCloudSave = useCallback(async () => {
    if (!user || !user.emailVerified || !user.email) return;
    setSyncState('saving');
    setSyncError(null);
    try {
      await saveCloudProgress(
        user.uid,
        user.email,
        latestPayloadRef.current,
        cloudDocExistsRef.current
      );
      cloudDocExistsRef.current = true;
      setSyncState('saved');
      setLastSavedAt(new Date());
    } catch (err) {
      console.error('Manual save failed:', err);
      setSyncState('error');
      setSyncError('Could not save progress right now.');
    }
  }, [user]);

  const handleUpdateAnswers = (patch: Partial<SurveyAnswers>) => {
    setAnswers((prev) => ({ ...prev, ...patch }));
  };

  const handleCompleteSurvey = () => {
    setHasCompletedSurvey(true);
    setView('explore');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFillSample = () => {
    setAnswers({
      locationRequirement: 'open_dmv',
      areas: ['dc', 'montgomery_md', 'arlington_alexandria_va'],
      isFirstTimeBuyer: true,
      monthlyBudget: 3500,
      incomeBand: '135k_185k',
      savingsBand: '35k_70k',
      creditBand: '680_739',
      minBedrooms: 3,
      commuteStyle: 'hybrid_metro_parking',
      structurePreference: 'open_exploring',
      priorities: ['historic_brick', 'low_no_hoa', 'private_yard'],
      priorityRanking: [
        'historic_brick',
        'walkable_metro',
        'low_no_hoa',
        'private_yard',
        'basement_garage',
        'modern_movein',
      ],
    });
    setSurveyStep(10);
    setHasCompletedSurvey(true);
    setView('explore');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRateHome = (listingId: string, decision: 'like' | 'pass') => {
    setRatings((prev) => {
      const filtered = prev.filter((r) => r.listingId !== listingId);
      return [...filtered, { listingId, decision, timestamp: Date.now() }];
    });
  };

  const handleUndoLastRating = () => {
    setRatings((prev) => prev.slice(0, -1));
  };

  const handleResetAll = () => {
    skipNextAutoSaveRef.current = true;
    setAnswers(DEFAULT_SURVEY_ANSWERS);
    setSurveyStep(1);
    setHasCompletedSurvey(false);
    setHasVisitedSearchKit(false);
    setHasVisitedAssistance(false);
    setHasVisitedQuiz(false);
    setHasVisitedGuides(false);
    setRatings([]);
    setView('welcome');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    if (user && user.emailVerified && cloudDocExistsRef.current) {
      cloudDocExistsRef.current = false;
      deleteCloudProgress(user.uid)
        .then(() => {
          setLastSavedAt(null);
          setSyncState('idle');
        })
        .catch((err) => {
          console.error('Could not clear cloud progress:', err);
        });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateTo = (nextView: AppView) => {
    if (nextView === 'search-kit') setHasVisitedSearchKit(true);
    if (nextView === 'assistance-finance') setHasVisitedAssistance(true);
    if (nextView === 'neighborhood-quiz') setHasVisitedQuiz(true);
    if (nextView === 'guides') setHasVisitedGuides(true);
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplyQuizArea = (areaId: DMVAreaId) => {
    setAnswers((prev) => ({
      ...prev,
      areas: [areaId, ...prev.areas.filter((a) => a !== areaId)],
    }));
    navigateTo('search-kit');
  };

  const isStepCompleted = (stepId: AppView): boolean => {
    if (stepId === 'survey') return hasCompletedSurvey;
    if (stepId === 'explore') {
      return (
        ratings.length >= 3 ||
        (ratings.length >= 1 &&
          (view === 'search-kit' ||
            view === 'assistance-finance' ||
            view === 'neighborhood-quiz' ||
            view === 'guides' ||
            hasVisitedSearchKit))
      );
    }
    if (stepId === 'search-kit') return hasVisitedSearchKit && view !== 'search-kit';
    if (stepId === 'assistance-finance')
      return hasVisitedAssistance && view !== 'assistance-finance';
    if (stepId === 'neighborhood-quiz') return hasVisitedQuiz && view !== 'neighborhood-quiz';
    if (stepId === 'guides') return hasVisitedGuides && view !== 'guides';
    return false;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F4] text-[#1B1633]">
      {/* Header with Brand + Cute Bubbly Completion Path */}
      <header className="border-b border-[#CFC9DB] bg-[#FFFFFF]">
        <div className="max-w-6xl mx-auto px-6 py-3.5 flex items-center justify-between gap-4">
          {/* Brand Title */}
          <button
            type="button"
            onClick={() => navigateTo('welcome')}
            className="inline-flex items-center gap-2.5 text-left group whitespace-nowrap shrink-0"
          >
            <span className="w-9 h-9 rounded-full bg-[#CE4C6D]/14 border border-[#CE4C6D]/35 text-[#CE4C6D] flex items-center justify-center group-hover:bg-[#CE4C6D] group-hover:text-white transition-colors">
              <Home className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#3A2B6D] group-hover:text-[#CE4C6D] transition-colors">
              Your Home Buying Adventure
            </span>
          </button>

          {/* Account Login & Start Over Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                user
                  ? 'border-[#269789]/55 bg-[#269789]/12 text-[#155E56] hover:bg-[#269789]/20'
                  : 'border-[#CE4C6D] bg-[#CE4C6D] text-white hover:bg-[#B03656]'
              }`}
            >
              {user ? (
                <>
                  <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="max-w-[150px] sm:max-w-[200px] truncate">
                    {user.email}
                  </span>
                </>
              ) : (
                <>
                  <UserIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Sign In to Save</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleResetAll}
              className="px-4 py-2 rounded-full border border-[#3A2B6D]/30 bg-[#FBF8F4] text-sm font-semibold text-[#3A2B6D] hover:bg-[#EEBC8E]/30 hover:border-[#3A2B6D] transition-colors whitespace-nowrap shrink-0"
            >
              Start Over
            </button>
          </div>
        </div>

        {/* Cute Bubbly Journey Path that colors in with completion */}
        <nav
          aria-label="Homebuying adventure path"
          className="border-t border-[#EAE4F2] bg-[#FBF8F4]/80 px-4 sm:px-6 py-3 overflow-x-auto"
        >
          <ol className="max-w-7xl mx-auto flex items-center justify-start xl:justify-center gap-1.5 sm:gap-2 min-w-max">
            {PATH_STEPS.map((step, idx) => {
              const isActive = view === step.id;
              const completed = isStepCompleted(step.id);
              const nextStep = PATH_STEPS[idx + 1];
              const nextReached =
                nextStep && (view === nextStep.id || isStepCompleted(nextStep.id));
              const trailColored = completed || (isActive && idx === 0 && surveyStep > 1);
              const dot1Filled = trailColored || isActive;
              const dot2Filled = completed;
              const dot3Filled = completed && Boolean(nextReached);

              return (
                <li key={step.id} className="flex items-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => navigateTo(step.id)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`group inline-flex items-center gap-2 pl-1.5 pr-4 py-1.5 rounded-full border-2 text-sm font-bold transition-all duration-200 whitespace-nowrap shrink-0 ${
                      isActive
                        ? `${step.activeBg} ${step.activeBorder} text-white ring-4 ring-[#EEBC8E]/70 shadow-sm`
                        : completed
                          ? `${step.completedBg} ${step.completedBorder} ${step.completedText} hover:scale-[1.02]`
                          : 'bg-[#FFFFFF] border-[#D8D1E6] text-[#3E3757] hover:border-[#3A2B6D] hover:text-[#3A2B6D]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold transition-colors shrink-0 ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : completed
                            ? `${step.badgeFill} text-white`
                            : 'bg-[#F3EFF8] text-[#3A2B6D] group-hover:bg-[#EEBC8E]/40'
                      }`}
                    >
                      {completed ? (
                        <Check className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                      ) : (
                        step.stepNum
                      )}
                    </span>
                    <span>{step.label}</span>
                  </button>

                  {/* Bubbly stepping-stone dots connecting each bubble */}
                  {idx < PATH_STEPS.length - 1 && (
                    <span
                      className="flex items-center gap-1.5 px-0.5"
                      aria-hidden="true"
                    >
                      <span
                        className={`w-2 h-2 rounded-full transition-colors duration-300 translate-y-0.5 ${
                          dot1Filled ? step.dotFill : 'bg-[#D8D1E6]'
                        }`}
                      />
                      <span
                        className={`w-2.5 h-2.5 rounded-full transition-colors duration-300 -translate-y-0.5 ${
                          dot2Filled ? step.dotFill : dot1Filled ? 'bg-[#EEBC8E]' : 'bg-[#D8D1E6]'
                        }`}
                      />
                      <span
                        className={`w-2 h-2 rounded-full transition-colors duration-300 translate-y-0.5 ${
                          dot3Filled
                            ? nextStep.dotFill
                            : dot2Filled
                              ? step.dotFill
                              : 'bg-[#D8D1E6]'
                        }`}
                      />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        {loadingHomes &&
        (view === 'explore' || view === 'search-kit') ? (
          <div className="max-w-3xl mx-auto px-6 py-20 text-center">
            <p className="text-base font-medium text-[#3E3757]">Loading DMV home examples...</p>
          </div>
        ) : (
          <>
            {view === 'welcome' && (
              <WelcomeView onBegin={() => navigateTo('survey')} />
            )}

            {view === 'survey' && (
              <SurveyFlow
                answers={answers}
                step={surveyStep}
                onChangeStep={(next) => {
                  setSurveyStep(next);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onUpdateAnswers={handleUpdateAnswers}
                onCompleteSurvey={handleCompleteSurvey}
                onFillSample={handleFillSample}
              />
            )}

            {view === 'explore' && (
              <ExploreDeck
                homes={homes}
                answers={answers}
                ratings={ratings}
                onRateHome={handleRateHome}
                onUndoLastRating={handleUndoLastRating}
                onFinishToSearchKit={() => navigateTo('search-kit')}
                onEditSurvey={() => {
                  setSurveyStep(3);
                  navigateTo('survey');
                }}
              />
            )}

            {view === 'search-kit' && (
              <SearchKitView
                homes={homes}
                answers={answers}
                ratings={ratings}
                onBackToDeck={() => navigateTo('explore')}
                onEditSurvey={() => {
                  setSurveyStep(1);
                  navigateTo('survey');
                }}
                onOpenAssistanceFinance={() => navigateTo('assistance-finance')}
                onOpenNeighborhoodQuiz={() => navigateTo('neighborhood-quiz')}
              />
            )}

            {view === 'assistance-finance' && (
              <AssistanceFinanceView
                answers={answers}
                onUpdateAnswers={handleUpdateAnswers}
                onGoToNeighborhoodQuiz={() => navigateTo('neighborhood-quiz')}
                onBackToSearchKit={() => navigateTo('search-kit')}
              />
            )}

            {view === 'neighborhood-quiz' && (
              <NeighborhoodQuizView onApplyAreaAndSearch={handleApplyQuizArea} />
            )}

            {view === 'guides' && (
              <DMVGuidesView
                hasCompletedSurvey={hasCompletedSurvey}
                onReturnToFlow={() => navigateTo(hasCompletedSurvey ? 'explore' : 'survey')}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Editorial Footer with Official Sources */}
      <footer className="border-t border-[#CFC9DB] bg-[#FFFFFF] mt-14">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-sm text-[#3E3757]">
          <span>Your Home Buying Adventure · Estimates for educational planning only</span>
          <div className="flex flex-wrap items-center gap-5 font-semibold">
            <a
              href="https://www.virginiahousing.com/homebuyers"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#3A2B6D] hover:text-[#CE4C6D] underline underline-offset-4"
            >
              Virginia Housing
            </a>
            <a
              href="https://www.marylandhomeownership.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#3A2B6D] hover:text-[#CE4C6D] underline underline-offset-4"
            >
              Maryland Homeownership
            </a>
            <a
              href="https://www.hud.gov/helping-americans/buying-a-home"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#3A2B6D] hover:text-[#CE4C6D] underline underline-offset-4"
            >
              HUD Buying a Home
            </a>
          </div>
        </div>
      </footer>

      {/* Login / Saved Progress Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        syncState={syncState}
        lastSavedAt={lastSavedAt}
        syncError={syncError}
        onSaveNow={handleManualCloudSave}
      />

      {/* Floating AI Homebuying Helper */}
      <HomebuyingChatbot answers={answers} currentView={view} />
    </div>
  );
}
