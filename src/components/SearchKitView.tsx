import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  GraduationCap,
  HeartPulse,
  MapPin,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  TrainFront,
  Trees,
} from 'lucide-react';
import { DMV_AREA_OPTIONS } from '../data/dmvData';
import {
  DMVAreaId,
  HomeCandidate,
  HomeRating,
  NeighborhoodMatchProfile,
  SurveyAnswers,
} from '../types/homebuying';
import {
  buildBuyerPersonaProfile,
  buildPortalSearchLinks,
  buildPreferenceSummary,
  buildReadinessAssessment,
  buildStructuredHomebuyerSummary,
  estimatePriceRangeFromSurvey,
  formatCurrency,
  getMatchedPrograms,
} from '../utils/homebuyingEngine';
import { downloadBuyerSummaryPdf } from '../utils/pdfSummaryGenerator';

interface SearchKitViewProps {
  homes: HomeCandidate[];
  answers: SurveyAnswers;
  ratings: HomeRating[];
  onBackToDeck: () => void;
  onEditSurvey: () => void;
  onOpenAssistanceFinance: () => void;
  onOpenNeighborhoodQuiz: () => void;
}

const EXTRA_KEYWORD_SUGGESTIONS = [
  'brick',
  'front porch',
  'fenced yard',
  'finished basement',
  'no HOA',
  'walk to metro',
  'garage',
  'updated kitchen',
  'hardwood floors',
  'balcony',
];

const NeighborhoodCard: React.FC<{
  neighborhood: NeighborhoodMatchProfile;
  rank?: number;
  onSelectArea: (areaId: DMVAreaId) => void;
}> = ({ neighborhood, rank, onSelectArea }) => {
  return (
    <article className="bg-[#FFFFFF] border border-[#CFC9DB] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {rank !== undefined && (
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#CE4C6D] text-white font-mono text-sm font-bold shrink-0">
                  #{rank}
                </span>
              )}
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#3A2B6D]">
                {neighborhood.name}
              </h3>
            </div>
            <p className="text-sm font-medium text-[#3E3757] mt-0.5 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#217D8E] shrink-0" aria-hidden="true" />
              <span>{neighborhood.cityState}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-[#196F65] tabular-nums">
                {neighborhood.priceRangeLabel}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#269789]/14 border border-[#269789]/40 text-sm font-bold text-[#155E56] tabular-nums whitespace-nowrap">
              {neighborhood.matchScore}% match
            </span>
            <span className="px-3 py-1 rounded-full bg-[#EEBC8E]/30 text-sm font-semibold text-[#3A2B6D] whitespace-nowrap">
              {neighborhood.financeFitLabel}
            </span>
          </div>
        </div>

        <p className="mt-3 text-sm text-[#1B1633] leading-relaxed">{neighborhood.whyItMatches}</p>

        {/* 5 Requested Neighborhood Traits */}
        <dl className="mt-4 pt-4 border-t border-[#E6E0EE] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-sm">
          <div className="flex items-start gap-2.5">
            <GraduationCap className="w-4 h-4 text-[#3A2B6D] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <dt className="font-bold text-[#3A2B6D]">School ratings</dt>
              <dd className="text-[#1B1633] mt-0.5 leading-snug">{neighborhood.schoolRatings}</dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <HeartPulse className="w-4 h-4 text-[#CE4C6D] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <dt className="font-bold text-[#3A2B6D]">Close to hospital</dt>
              <dd className="text-[#1B1633] mt-0.5 leading-snug">{neighborhood.closeToHospital}</dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Trees className="w-4 h-4 text-[#196F65] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <dt className="font-bold text-[#3A2B6D]">Number of playgrounds</dt>
              <dd className="text-[#1B1633] mt-0.5 leading-snug">{neighborhood.numberOfPlaygrounds}</dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <TrainFront className="w-4 h-4 text-[#217D8E] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <dt className="font-bold text-[#3A2B6D]">Metro access</dt>
              <dd className="text-[#1B1633] mt-0.5 leading-snug">{neighborhood.metroAccess}</dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5 sm:col-span-2 lg:col-span-2">
            <ShieldCheck className="w-4 h-4 text-[#196F65] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <dt className="font-bold text-[#3A2B6D]">Safety ratings</dt>
              <dd className="text-[#1B1633] mt-0.5 leading-snug">{neighborhood.safetyRatings}</dd>
            </div>
          </div>
        </dl>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={() => onSelectArea(neighborhood.areaId)}
          className="text-sm font-bold text-[#B03656] hover:text-[#3A2B6D] underline underline-offset-4 transition-colors"
        >
          Use {neighborhood.cityState} in Zillow &amp; Redfin Search below
        </button>
      </div>
    </article>
  );
};

export const SearchKitView: React.FC<SearchKitViewProps> = ({
  homes,
  answers,
  ratings,
  onBackToDeck,
  onEditSurvey,
  onOpenAssistanceFinance,
  onOpenNeighborhoodQuiz,
}) => {
  const preferenceSummary = useMemo(
    () => buildPreferenceSummary(answers, ratings, homes),
    [answers, ratings, homes]
  );

  const buyerProfile = useMemo(
    () => buildBuyerPersonaProfile(answers, ratings, homes),
    [answers, ratings, homes]
  );

  const readinessAssessment = useMemo(
    () => buildReadinessAssessment(answers, ratings, homes),
    [answers, ratings, homes]
  );

  const structuredSummary = useMemo(
    () => buildStructuredHomebuyerSummary(answers, ratings, homes),
    [answers, ratings, homes]
  );

  const estimatedRange = useMemo(() => estimatePriceRangeFromSurvey(answers), [answers]);

  const likedHomes = useMemo(
    () =>
      ratings
        .filter((r) => r.decision === 'like')
        .map((r) => homes.find((h) => h.listing_id === r.listingId))
        .filter((h): h is HomeCandidate => Boolean(h)),
    [ratings, homes]
  );

  // Order area buttons so prioritized / must-live areas appear first while keeping all DMV areas open
  const orderedAreaOptions = useMemo(() => {
    if (answers.areas.length === 0) return DMV_AREA_OPTIONS;
    const priority = DMV_AREA_OPTIONS.filter((a) => answers.areas.includes(a.id));
    const others = DMV_AREA_OPTIONS.filter((a) => !answers.areas.includes(a.id));
    return [...priority, ...others];
  }, [answers.areas]);

  const initialAreas: DMVAreaId[] =
    answers.areas.length > 0 ? answers.areas : ['dc', 'montgomery_md', 'arlington_alexandria_va'];

  const [selectedArea, setSelectedArea] = useState<DMVAreaId>(initialAreas[0]);
  const [maxPrice, setMaxPrice] = useState<number>(estimatedRange.maxPrice);
  const [minBeds, setMinBeds] = useState<number>(answers.minBedrooms || 2);
  const [maxHoa, setMaxHoa] = useState<number | null>(preferenceSummary.maxRecommendedHoa);
  const [includeDetached, setIncludeDetached] = useState<boolean>(
    answers.structurePreference === 'detached_single' ||
      answers.structurePreference === 'open_exploring' ||
      likedHomes.some((h) => h.structureBucket === 'detached_single') ||
      likedHomes.length === 0
  );
  const [includeTownhouse, setIncludeTownhouse] = useState<boolean>(
    answers.structurePreference === 'townhouse_rowhouse' ||
      answers.structurePreference === 'open_exploring' ||
      likedHomes.some((h) => h.structureBucket === 'townhouse_rowhouse') ||
      likedHomes.length === 0
  );
  const [includeCondo, setIncludeCondo] = useState<boolean>(
    answers.structurePreference === 'condo_coop' ||
      answers.structurePreference === 'open_exploring' ||
      likedHomes.some((h) => h.structureBucket === 'condo_coop')
  );

  const allAvailableKeywords = useMemo(() => {
    const merged = new Set<string>([
      ...preferenceSummary.suggestedKeywords,
      ...EXTRA_KEYWORD_SUGGESTIONS,
    ]);
    return Array.from(merged);
  }, [preferenceSummary.suggestedKeywords]);

  const [activeKeywords, setActiveKeywords] = useState<string[]>(
    preferenceSummary.suggestedKeywords.slice(0, 5)
  );
  const [customKeywordInput, setCustomKeywordInput] = useState('');
  const [copiedBanner, setCopiedBanner] = useState<string | null>(null);
  const [filtersExpanded, setFiltersExpanded] = useState<boolean>(false);
  const [showMoreNeighborhoods, setShowMoreNeighborhoods] = useState<boolean>(false);

  useEffect(() => {
    if (answers.areas.length > 0) {
      setSelectedArea(answers.areas[0]);
    }
  }, [answers.areas]);

  const portalLinks = useMemo(
    () =>
      buildPortalSearchLinks({
        areaId: selectedArea,
        maxPrice,
        minBeds,
        maxHoa,
        includeDetached,
        includeTownhouse,
        includeCondo,
        activeKeywords,
      }),
    [
      selectedArea,
      maxPrice,
      minBeds,
      maxHoa,
      includeDetached,
      includeTownhouse,
      includeCondo,
      activeKeywords,
    ]
  );

  const matchedPrograms = useMemo(() => getMatchedPrograms(answers), [answers]);

  const toggleKeyword = (keyword: string) => {
    setActiveKeywords((prev) =>
      prev.includes(keyword) ? prev.filter((k) => k !== keyword) : [...prev, keyword]
    );
  };

  const handleAddCustomKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customKeywordInput.trim();
    if (!cleaned) return;
    if (!activeKeywords.includes(cleaned)) {
      setActiveKeywords((prev) => [...prev, cleaned]);
    }
    setCustomKeywordInput('');
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBanner(label);
      setTimeout(() => setCopiedBanner(null), 2600);
    } catch {
      setCopiedBanner('Could not copy automatically—select and copy the text below.');
      setTimeout(() => setCopiedBanner(null), 3200);
    }
  };

  const handleDownloadPdf = () => {
    const homeTypes = [
      includeDetached ? 'Single-Family House' : null,
      includeTownhouse ? 'Townhouse / Rowhouse' : null,
      includeCondo ? 'Condo / Co-op' : null,
    ].filter((item): item is string => Boolean(item));

    downloadBuyerSummaryPdf({
      answers,
      buyerProfile,
      structuredSummary,
      readiness: readinessAssessment,
      portalLinks,
      matchedPrograms,
      likedHomes,
      activeFilters: {
        areaLabel: portalLinks.areaLabel,
        maxPrice,
        minBeds,
        maxHoa,
        homeTypes,
        activeKeywords,
      },
    });
    setCopiedBanner('Your personalized homebuyer profile PDF has been downloaded!');
    setTimeout(() => setCopiedBanner(null), 3000);
  };

  const handleJumpToSearchArea = (areaId: DMVAreaId) => {
    setSelectedArea(areaId);
    const el = document.getElementById('zillow-redfin-search-card');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const { financialSummary, homeCharacteristics, topNeighborhoods, moreNeighborhoods } =
    structuredSummary;

  return (
    <section className="max-w-5xl mx-auto px-6 py-10 md:py-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-6 pb-8 border-b border-[#CFC9DB]">
        <div>
          <p className="text-sm font-semibold text-[#196F65] mb-2">
            Your Custom Homebuyer Profile &amp; DMV Search Kit · {likedHomes.length} liked homes
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-[#3A2B6D]">
            {buyerProfile.archetypeTitle}
          </h1>
          <p className="mt-2 text-lg font-medium text-[#B03656]">
            &ldquo;{buyerProfile.tagline}&rdquo;
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3A2B6D] text-white text-sm font-bold hover:bg-[#2A1E52] transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Download PDF Summary
          </button>
          <button
            type="button"
            onClick={() => copyText(buyerProfile.shareableText, 'Your homebuyer profile was copied!')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#CE4C6D] bg-[#FFFFFF] text-sm font-bold text-[#B03656] hover:bg-[#CE4C6D] hover:text-white transition-colors whitespace-nowrap"
          >
            <Copy className="w-4 h-4" />
            Copy My Profile
          </button>
          <button
            type="button"
            onClick={onBackToDeck}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#3A2B6D]/35 bg-[#FFFFFF] text-sm font-semibold text-[#3A2B6D] hover:border-[#3A2B6D] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Rate More Homes
          </button>
          <button
            type="button"
            onClick={onEditSurvey}
            className="px-4 py-2.5 rounded-xl border border-[#3A2B6D]/35 bg-[#FFFFFF] text-sm font-semibold text-[#3A2B6D] hover:border-[#3A2B6D] transition-colors whitespace-nowrap"
          >
            Update Survey
          </button>
        </div>
      </div>

      {/* Copy Toast */}
      {copiedBanner && (
        <div
          role="status"
          className="mt-6 px-5 py-3.5 rounded-xl bg-[#196F65] text-white text-sm font-semibold flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{copiedBanner}</span>
        </div>
      )}

      {/* 1. FINANCIAL SUMMARY */}
      <div className="mt-8 bg-[#FFFFFF] border border-[#CFC9DB] rounded-2xl p-6 md:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-[#3A2B6D]">Financial Summary</h2>
          <span className="text-sm font-semibold text-[#196F65]">
            {financialSummary.targetPriceLabel}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="p-5 rounded-xl bg-[#EEBC8E]/22">
            <div className="text-sm font-bold text-[#3A2B6D]">Total Cost Feasible</div>
            <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold text-[#1B1633] tabular-nums">
              {financialSummary.totalCostFeasible}
            </div>
            <p className="mt-2 text-sm text-[#3E3757] leading-relaxed">
              {financialSummary.downPaymentNote}
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#EEBC8E]/22">
            <div className="text-sm font-bold text-[#3A2B6D]">
              Expected Monthly Mortgage (Range)
            </div>
            <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold text-[#196F65] tabular-nums">
              {financialSummary.expectedMonthlyRange}
            </div>
            <p className="mt-2 text-sm text-[#3E3757] leading-relaxed">
              {financialSummary.monthlyRangeNote}
            </p>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-[#E0DAE8]">
          <h3 className="text-base font-bold text-[#3A2B6D] mb-3">
            Other Fees &amp; Taxes That Are Relevant
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {financialSummary.otherFeesAndTaxes.map((item) => (
              <div key={item.label} className="p-4 rounded-xl bg-[#FBF8F4] border border-[#E6E0EE]">
                <div className="text-sm font-bold text-[#3A2B6D]">{item.label}</div>
                <p className="mt-1 text-sm text-[#1B1633] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. HOME CHARACTERISTICS */}
      <div className="mt-8 bg-[#FFFFFF] border border-[#CFC9DB] rounded-2xl p-6 md:p-8">
        <h2 className="font-display text-2xl font-bold text-[#3A2B6D]">Home Characteristics</h2>

        <div className="mt-4">
          <h3 className="text-sm font-bold text-[#196F65]">General Description</h3>
          <p className="mt-1.5 text-base text-[#1B1633] leading-relaxed">
            {homeCharacteristics.generalDescription}
          </p>
        </div>

        <div className="mt-6 pt-5 border-t border-[#E0DAE8] grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-base font-bold text-[#3A2B6D] mb-3">Key Features Desired</h3>
            <ul className="space-y-2.5">
              {homeCharacteristics.keyFeaturesDesired.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5 text-sm text-[#1B1633]">
                  <Check className="w-4 h-4 text-[#269789] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="leading-snug font-medium">{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-base font-bold text-[#B03656] mb-3">Things to Watch Out For</h3>
            <ul className="space-y-2.5">
              {homeCharacteristics.thingsToWatchOutFor.map((warn) => (
                <li key={warn} className="flex items-start gap-2.5 text-sm text-[#1B1633]">
                  <AlertTriangle
                    className="w-4 h-4 text-[#CE4C6D] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="leading-snug">{warn}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 3. NEIGHBORHOOD BREAKDOWN */}
      <div className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#3A2B6D]">
              Neighborhood Breakdown
            </h2>
            <p className="mt-1 text-base text-[#3E3757]">
              Your top 3 DMV neighborhood matches based on your finances, location priorities, and home style.
            </p>
          </div>
          {answers.locationRequirement === 'must_live' && answers.areas.length > 0 && (
            <span className="px-3.5 py-1.5 rounded-full bg-[#CE4C6D]/12 border border-[#CE4C6D]/40 text-sm font-bold text-[#9F2D4B]">
              Prioritizing your must-live area
            </span>
          )}
        </div>

        <div className="space-y-4">
          {topNeighborhoods.map((nbhd, idx) => (
            <NeighborhoodCard
              key={nbhd.id}
              neighborhood={nbhd}
              rank={idx + 1}
              onSelectArea={handleJumpToSearchArea}
            />
          ))}
        </div>

        {/* Dropdown to show more neighborhoods based on finances */}
        {moreNeighborhoods.length > 0 && (
          <div className="mt-5">
            <button
              type="button"
              onClick={() => setShowMoreNeighborhoods((prev) => !prev)}
              aria-expanded={showMoreNeighborhoods}
              className="w-full flex flex-wrap items-center justify-between gap-3 px-5 py-4 rounded-2xl bg-[#FFFFFF] border border-[#CFC9DB] hover:border-[#3A2B6D] transition-colors text-left"
            >
              <div>
                <span className="font-display text-base sm:text-lg font-bold text-[#3A2B6D] block">
                  Show more neighborhoods based on your finances ({moreNeighborhoods.length} more)
                </span>
                <span className="text-sm text-[#3E3757]">
                  Compare additional DC, Maryland, and Virginia areas sorted by fit for your{' '}
                  {financialSummary.totalCostFeasible} range.
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#B03656] whitespace-nowrap">
                {showMoreNeighborhoods ? 'Hide extra neighborhoods' : 'View more neighborhoods'}
                {showMoreNeighborhoods ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </button>

            {showMoreNeighborhoods && (
              <div className="mt-4 space-y-4">
                {moreNeighborhoods.map((nbhd) => (
                  <NeighborhoodCard
                    key={nbhd.id}
                    neighborhood={nbhd}
                    onSelectArea={handleJumpToSearchArea}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Primary Action Card: Launch Zillow & Redfin + Collapsed Fine-Tune Filters */}
      <div
        id="zillow-redfin-search-card"
        className="mt-10 bg-[#FFFFFF] border border-[#CFC9DB] rounded-2xl p-6 md:p-8"
      >
        <h2 className="font-display text-2xl font-bold text-[#3A2B6D]">
          Pick a DMV area &amp; open your pre-filtered search
        </h2>
        <p className="text-base text-[#3E3757] mt-1">
          {answers.locationRequirement === 'must_live' && answers.areas.length > 0
            ? 'Your required areas are listed first, with all other DMV areas open anytime—both links update automatically.'
            : 'Switch areas anytime—both links update automatically with your budget, bedrooms, home types, HOA limit, and keywords.'}
        </p>

        {/* Area Selector Buttons (Prioritized first, all open) */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          {orderedAreaOptions.map((area) => {
            const active = selectedArea === area.id;
            const inSurvey = answers.areas.includes(area.id);
            return (
              <button
                key={area.id}
                type="button"
                onClick={() => setSelectedArea(area.id)}
                className={`px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#3A2B6D] text-white border-[#3A2B6D]'
                    : inSurvey
                      ? 'bg-[#FBF8F4] text-[#3A2B6D] border-[#CE4C6D] hover:bg-[#EEBC8E]/20'
                      : 'bg-[#FBF8F4] text-[#3E3757] border-[#CFC9DB] hover:text-[#3A2B6D] hover:border-[#3A2B6D]'
                }`}
              >
                {area.label}
                {inSurvey && answers.locationRequirement === 'must_live' ? ' ★' : ''}
              </button>
            );
          })}
        </div>

        {/* Big Clear Portal Buttons */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <a
            href={portalLinks.zillowUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-[#CE4C6D] text-white text-base font-bold hover:bg-[#B03656] transition-colors min-h-[56px]"
          >
            Open Search on Zillow
            <ExternalLink className="w-4 h-4" />
          </a>
          <a
            href={portalLinks.redfinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-[#217D8E] text-white text-base font-bold hover:bg-[#196270] transition-colors min-h-[56px]"
          >
            Open Search on Redfin
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>

        {/* Copyable Keywords & Filter Summary */}
        <div className="mt-7 pt-6 border-t border-[#E0DAE8] grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-sm font-bold text-[#3A2B6D]">
                Keywords to paste into Zillow or Redfin
              </span>
              <button
                type="button"
                onClick={() =>
                  copyText(portalLinks.keywordQuery || 'brick, hardwood', 'Keywords copied to clipboard!')
                }
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#B03656] hover:text-[#3A2B6D] whitespace-nowrap"
              >
                <Copy className="w-4 h-4" />
                Copy Keywords
              </button>
            </div>
            <div className="p-4 rounded-xl bg-[#EEBC8E]/22 font-mono text-sm font-medium text-[#1B1633] break-words">
              {portalLinks.keywordQuery || 'No keywords selected — toggle options below'}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-sm font-bold text-[#3A2B6D]">Complete filter checklist</span>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    portalLinks.filterChecklistText,
                    'Full filter checklist copied to clipboard!'
                  )
                }
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#B03656] hover:text-[#3A2B6D] whitespace-nowrap"
              >
                <Copy className="w-4 h-4" />
                Copy Checklist
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-[#EEBC8E]/22 font-mono text-sm font-medium text-[#1B1633] whitespace-pre-wrap leading-relaxed">
              {portalLinks.filterChecklistText}
            </pre>
          </div>
        </div>

        {/* Collapsed Fine-Tune Filters & Keywords Drawer directly under Original Searches */}
        <div className="mt-7 pt-6 border-t border-[#E0DAE8]">
          <button
            type="button"
            onClick={() => setFiltersExpanded((prev) => !prev)}
            aria-expanded={filtersExpanded}
            className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#FBF8F4] border border-[#CFC9DB] hover:border-[#3A2B6D] transition-colors text-left"
          >
            <div>
              <span className="font-display text-base md:text-lg font-bold text-[#3A2B6D] block">
                Fine-tune your search filters &amp; keywords
              </span>
              <span className="text-sm font-medium text-[#3E3757] tabular-nums">
                Max {formatCurrency(maxPrice)} · {minBeds}+ bd ·{' '}
                {maxHoa !== null ? `HOA ≤ ${formatCurrency(maxHoa)}` : 'Any HOA'} ·{' '}
                {activeKeywords.length} keywords active
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#B03656] whitespace-nowrap">
              {filtersExpanded ? 'Hide options' : 'Customize filters'}
              {filtersExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </span>
          </button>

          {filtersExpanded && (
            <div className="mt-6 pt-2">
              <p className="text-base text-[#3E3757]">
                Adjust any filter below—your Zillow and Redfin buttons above update right away.
              </p>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Max Price */}
                <div>
                  <label htmlFor="kit-max-price" className="block text-sm font-bold text-[#3A2B6D]">
                    Maximum price:{' '}
                    <span className="font-mono tabular-nums text-[#196F65]">
                      {formatCurrency(maxPrice)}
                    </span>
                  </label>
                  <input
                    id="kit-max-price"
                    type="range"
                    min={300000}
                    max={950000}
                    step={15000}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="mt-3.5 w-full folio-slider"
                  />
                </div>

                {/* Min Beds */}
                <div>
                  <div className="text-sm font-bold text-[#3A2B6D]">Minimum bedrooms</div>
                  <div className="mt-2.5 flex gap-2">
                    {[1, 2, 3, 4].map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setMinBeds(b)}
                        className={`flex-1 py-2.5 rounded-lg border text-sm font-bold transition-colors ${
                          minBeds === b
                            ? 'bg-[#3A2B6D] text-white border-[#3A2B6D]'
                            : 'bg-[#FFFFFF] text-[#1B1633] border-[#CFC9DB] hover:border-[#3A2B6D]'
                        }`}
                      >
                        {b}+
                      </button>
                    ))}
                  </div>
                </div>

                {/* Max HOA */}
                <div>
                  <div className="text-sm font-bold text-[#3A2B6D]">Max monthly HOA / condo fee</div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {[
                      { val: 0, label: '$0' },
                      { val: 150, label: '$150' },
                      { val: 350, label: '$350' },
                      { val: 550, label: '$550' },
                      { val: null, label: 'Any' },
                    ].map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => setMaxHoa(opt.val)}
                        className={`px-3.5 py-2 rounded-lg border text-sm font-semibold transition-colors whitespace-nowrap ${
                          maxHoa === opt.val
                            ? 'bg-[#3A2B6D] text-white border-[#3A2B6D]'
                            : 'bg-[#FFFFFF] text-[#1B1633] border-[#CFC9DB] hover:border-[#3A2B6D]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Home Types */}
              <div className="mt-8">
                <div className="text-sm font-bold text-[#3A2B6D] mb-3">Home types to include</div>
                <div className="flex flex-wrap gap-3">
                  {[
                    {
                      label: 'Single-Family House',
                      checked: includeDetached,
                      toggle: () => setIncludeDetached((v) => !v),
                    },
                    {
                      label: 'Townhouse / Rowhouse',
                      checked: includeTownhouse,
                      toggle: () => setIncludeTownhouse((v) => !v),
                    },
                    {
                      label: 'Condo / Co-op',
                      checked: includeCondo,
                      toggle: () => setIncludeCondo((v) => !v),
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.toggle}
                      aria-pressed={item.checked}
                      className={`px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap ${
                        item.checked
                          ? 'border-2 border-[#269789] bg-[#FFFFFF] text-[#1B1633]'
                          : 'border-[#CFC9DB] bg-[#FBF8F4] text-[#3E3757] hover:border-[#3A2B6D]'
                      }`}
                    >
                      {item.checked ? 'Included: ' : 'Excluded: '}
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggleable Keywords */}
              <div className="mt-8">
                <div className="text-sm font-bold text-[#3A2B6D] mb-3">
                  Click keywords to turn them on or off
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {Array.from(new Set([...allAvailableKeywords, ...activeKeywords])).map((kw) => {
                    const active = activeKeywords.includes(kw);
                    return (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => toggleKeyword(kw)}
                        aria-pressed={active}
                        className={`px-4 py-2 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#CE4C6D] text-white border-[#CE4C6D]'
                            : 'bg-[#FFFFFF] text-[#1B1633] border-[#CFC9DB] hover:border-[#3A2B6D]'
                        }`}
                      >
                        {kw}
                      </button>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleAddCustomKeyword}
                  className="mt-4 flex flex-wrap gap-2.5 max-w-md"
                >
                  <input
                    type="text"
                    value={customKeywordInput}
                    onChange={(e) => setCustomKeywordInput(e.target.value)}
                    placeholder="Add your own keyword (e.g., fireplace)"
                    className="flex-1 min-w-[200px] px-4 py-2.5 rounded-xl border border-[#CFC9DB] bg-white text-base text-[#1B1633] placeholder:text-[#5B5473]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3A2B6D] text-white text-sm font-bold hover:bg-[#2A1E52] transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Next Step Path Buttons */}
      <div className="mt-12 pt-10 border-t border-[#CFC9DB]">
        <h2 className="font-display text-2xl md:text-3xl font-bold text-[#3A2B6D]">
          Continue Your Home Buying Adventure
        </h2>
        <p className="text-base text-[#3E3757] mt-1 max-w-2xl">
          Test down payments, mortgage rates, and DMV assistance grants on an interactive graph—or take our playful DMV neighborhood personality quiz.
        </p>

        <div className="mt-6 flex flex-wrap gap-4">
          <button
            type="button"
            onClick={onOpenAssistanceFinance}
            className="inline-flex items-center gap-2.5 px-7 py-4 rounded-xl bg-[#269789] text-white text-base font-bold hover:bg-[#196F65] transition-colors min-h-[56px] whitespace-nowrap"
          >
            Investigate Assistance &amp; Finance Options
            <ArrowRight className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onOpenNeighborhoodQuiz}
            className="inline-flex items-center gap-2.5 px-6 py-4 rounded-xl border-2 border-[#CE4C6D] bg-[#FFFFFF] text-[#B03656] text-base font-bold hover:bg-[#CE4C6D] hover:text-white transition-colors min-h-[56px] whitespace-nowrap"
          >
            <Sparkles className="w-5 h-5" />
            Take the DMV Neighborhood Quiz
          </button>
        </div>
      </div>
    </section>
  );
};
