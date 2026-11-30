import { DEFAULT_PRIORITY_RANKING, DMV_AREA_OPTIONS, RANKING_ITEMS } from '../data/dmvData';
import {
  AssistanceProgram,
  BuyerPersonaProfile,
  CreditBand,
  DMVAreaId,
  DownPaymentMode,
  HomebuyingReadinessAssessment,
  HomeCandidate,
  HomeRating,
  IncomeBand,
  MonthlyBreakdown,
  NeighborhoodMatchProfile,
  PreferenceSummary,
  PriorityTag,
  RankItemId,
  ReadinessPillar,
  SavingsBand,
  StructuredHomebuyerSummary,
  SurveyAnswers,
} from '../types/homebuying';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function getSavingsMidpoint(band: SavingsBand | null): number {
  switch (band) {
    case 'under_15k':
      return 10000;
    case '15k_35k':
      return 25000;
    case '35k_70k':
      return 50000;
    case '70k_120k':
      return 92000;
    case 'over_120k':
      return 145000;
    default:
      return 30000;
  }
}

export function getAssumedInterestRate(creditBand: CreditBand | null, isFha: boolean): number {
  if (isFha) {
    switch (creditBand) {
      case '580_639':
        return 6.65;
      case '640_679':
        return 6.35;
      case '680_739':
        return 6.1;
      case '740_plus':
        return 5.95;
      default:
        return 6.25;
    }
  }
  switch (creditBand) {
    case '580_639':
      return 7.15;
    case '640_679':
      return 6.8;
    case '680_739':
      return 6.45;
    case '740_plus':
      return 6.2;
    default:
      return 6.5;
  }
}

export function estimatePriceRangeFromSurvey(answers: SurveyAnswers): {
  minPrice: number;
  maxPrice: number;
  targetPrice: number;
} {
  const monthlyBudget = answers.monthlyBudget || 3200;
  const savings = getSavingsMidpoint(answers.savingsBand);
  const rate = getAssumedInterestRate(answers.creditBand, answers.creditBand === '580_639') / 100 / 12;
  const n = 360;
  const factor = (rate * Math.pow(1 + rate, n)) / (Math.pow(1 + rate, n) - 1);

  // Reserve ~24% of monthly payment for DMV taxes, insurance, and typical HOA/PMI
  const principalInterestBudget = Math.max(1100, monthlyBudget * 0.76);
  const estLoan = principalInterestBudget / factor;
  // Cap usable down payment portion at 80% of savings (keep closing costs buffer)
  const usableDown = Math.min(savings * 0.75, estLoan * 0.25);
  const rawTarget = Math.round((estLoan + usableDown) / 5000) * 5000;

  const targetPrice = Math.max(280000, Math.min(850000, rawTarget));
  const minPrice = Math.max(250000, Math.round((targetPrice * 0.72) / 5000) * 5000);
  const maxPrice = Math.min(900000, Math.round((targetPrice * 1.15) / 5000) * 5000);

  return { minPrice, maxPrice, targetPrice };
}

export function calculateMonthlyPayment(
  home: HomeCandidate,
  answers: SurveyAnswers,
  downMode: DownPaymentMode
): MonthlyBreakdown {
  const price = home.list_price;
  const isCoop = home.property_details.property_type.toLowerCase().includes('co-op');
  const savings = getSavingsMidpoint(answers.savingsBand);

  let downPaymentPercent = 5;
  let isFha = false;

  if (isCoop) {
    // Co-ops typically require at least 10% down in DC
    const fromSavingsPct = Math.min(25, Math.max(10, Math.round(((savings * 0.78) / price) * 100)));
    downPaymentPercent = downMode === 'my_savings' ? fromSavingsPct : 10;
  } else if (downMode === 'fha_3_5') {
    downPaymentPercent = 3.5;
    isFha = true;
  } else if (downMode === 'conv_5') {
    downPaymentPercent = 5;
  } else {
    // Use ~78% of stated savings for down payment (reserving remainder for closing costs)
    const pct = ((savings * 0.78) / price) * 100;
    downPaymentPercent = Math.min(25, Math.max(3.5, Math.round(pct * 10) / 10));
    isFha = downPaymentPercent < 5 && answers.creditBand === '580_639';
  }

  const downPaymentDollars = Math.round((price * downPaymentPercent) / 100);
  const loanAmount = Math.max(0, price - downPaymentDollars);
  const annualRate = getAssumedInterestRate(answers.creditBand, isFha);
  const monthlyRate = annualRate / 100 / 12;
  const termMonths = 360;

  const principalAndInterest =
    loanAmount > 0
      ? Math.round(
          (loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, termMonths))) /
            (Math.pow(1 + monthlyRate, termMonths) - 1)
        )
      : 0;

  const taxBundledInFee =
    home.financials_and_hoa.estimated_annual_property_tax === 0 &&
    home.financials_and_hoa.fee_includes.some((f) => f.toLowerCase().includes('tax'));

  const propertyTax = Math.round(home.financials_and_hoa.estimated_annual_property_tax / 12);

  // Condos/co-ops carry lower HO-6 interior insurance than detached/townhome HO-3
  const insuranceRate = home.structureBucket === 'condo_coop' ? 0.0014 : 0.0026;
  const homeInsurance = Math.round((price * insuranceRate) / 12);

  const hoaOrCoopFee = home.financials_and_hoa.monthly_fee;

  // FHA MIP (~0.55%/yr) or Conventional PMI (~0.62%/yr if under 20% down)
  let mortgageInsurance = 0;
  if (downPaymentPercent < 20) {
    const pmiAnnualRate = isFha ? 0.0055 : answers.creditBand === '740_plus' ? 0.0045 : 0.0068;
    mortgageInsurance = Math.round((loanAmount * pmiAnnualRate) / 12);
  }

  const totalMonthly =
    principalAndInterest + propertyTax + homeInsurance + hoaOrCoopFee + mortgageInsurance;

  return {
    principalAndInterest,
    propertyTax,
    homeInsurance,
    hoaOrCoopFee,
    mortgageInsurance,
    totalMonthly,
    downPaymentDollars,
    downPaymentPercent,
    interestRate: annualRate,
    taxBundledInFee,
  };
}

function isLowToModIncome(band: IncomeBand | null): boolean {
  return band === 'under_95k' || band === '95k_135k';
}

function isUnderMidHighCap(band: IncomeBand | null): boolean {
  return band === 'under_95k' || band === '95k_135k' || band === '135k_185k';
}

function meetsCredit640(band: CreditBand | null): boolean {
  return band === '640_679' || band === '680_739' || band === '740_plus';
}

function meetsCredit680(band: CreditBand | null): boolean {
  return band === '680_739' || band === '740_plus';
}

export function getMatchedPrograms(
  answers: SurveyAnswers,
  focusStates?: ('DC' | 'MD' | 'VA')[]
): AssistanceProgram[] {
  const selectedStates = new Set<'DC' | 'MD' | 'VA'>();

  if (focusStates && focusStates.length > 0) {
    focusStates.forEach((s) => selectedStates.add(s));
  } else {
    answers.areas.forEach((areaId) => {
      const found = DMV_AREA_OPTIONS.find((a) => a.id === areaId);
      if (found) selectedStates.add(found.state);
    });
    if (selectedStates.size === 0) {
      selectedStates.add('DC');
      selectedStates.add('MD');
      selectedStates.add('VA');
    }
  }

  const programs: AssistanceProgram[] = [];
  const firstTime = answers.isFirstTimeBuyer !== false;

  if (selectedStates.has('VA')) {
    if (firstTime && isLowToModIncome(answers.incomeBand)) {
      programs.push({
        id: 'va-dpa-grant',
        name: 'Virginia Housing DPA Grant',
        agency: 'Virginia Housing',
        jurisdiction: 'VA',
        eligibilityStatus: 'Likely Eligible',
        benefitHeadline: '2%–2.5% down payment gift (never repaid)',
        plainSummary:
          'Covers 2% with a Conventional Bond loan or 2.5% with an FHA Bond loan. Cannot be combined with the Plus Second Mortgage.',
        requirements: [
          'First-time buyer (no home owned in past 3 years)',
          'Meets Northern Virginia regional income limits',
          'Complete free Virginia Housing homebuyer class',
        ],
        officialUrl: 'https://www.virginiahousing.com/homebuyers',
        officialLabel: 'virginiahousing.com/homebuyers',
      });
    }

    programs.push({
      id: 'va-plus-second',
      name: 'Virginia Housing Plus Second Mortgage',
      agency: 'Virginia Housing',
      jurisdiction: 'VA',
      eligibilityStatus: meetsCredit640(answers.creditBand) && isUnderMidHighCap(answers.incomeBand)
        ? 'Likely Eligible'
        : 'Check Limits',
      benefitHeadline: meetsCredit680(answers.creditBand)
        ? 'Up to 5% down payment + extra 1.5% for closing costs'
        : 'Up to 5% down payment assistance (30-year second loan)',
      plainSummary:
        'Open to both first-time and repeat buyers with higher income caps than the grant. Repaid as a small fixed monthly second loan.',
      requirements: [
        meetsCredit680(answers.creditBand)
          ? 'Your 680+ credit unlocks the extra 1.5% closing cost option'
          : 'Credit score 680+ unlocks an extra 1.5% toward closing costs',
        'Paired with a Virginia Housing FHA or Conventional first mortgage',
        'Complete Virginia Housing homebuyer education class',
      ],
      officialUrl: 'https://www.virginiahousing.com/homebuyers',
      officialLabel: 'virginiahousing.com/homebuyers',
    });
  }

  if (selectedStates.has('MD')) {
    programs.push({
      id: 'md-mmp',
      name: firstTime ? 'Maryland 1st Time Advantage (MMP)' : 'Maryland Flex Loan (MMP)',
      agency: 'Maryland Homeownership (DHCD)',
      jurisdiction: 'MD',
      eligibilityStatus:
        meetsCredit640(answers.creditBand) && isUnderMidHighCap(answers.incomeBand)
          ? 'Likely Eligible'
          : 'Check Limits',
      benefitHeadline: '$6,000 or 3%–5% at 0% interest (no monthly payment)',
      plainSummary:
        'Deferred second loan with zero monthly payments—only repaid when you sell, refinance, or pay off the home. First-time MD buyers also save on state transfer tax.',
      requirements: [
        'Minimum middle credit score typically 640 or higher',
        'Primary residence within county income and price limits',
        'Complete approved Maryland homebuyer education course',
      ],
      officialUrl: 'https://www.marylandhomeownership.com/',
      officialLabel: 'marylandhomeownership.com',
    });
  }

  if (selectedStates.has('DC')) {
    if (firstTime && isLowToModIncome(answers.incomeBand)) {
      programs.push({
        id: 'dc-hpap',
        name: 'DC HPAP + Homestead Deduction',
        agency: 'DC DHCD',
        jurisdiction: 'DC',
        eligibilityStatus: 'Likely Eligible',
        benefitHeadline: 'Tiered interest-free gap financing + up to $4,000 closing help',
        plainSummary:
          'Provides substantial deferred or low-payment gap assistance for DC first-time buyers, plus the DC Homestead Deduction lowers annual property taxes.',
        requirements: [
          'First-time homebuyer purchasing inside Washington, DC',
          'HUD-approved homebuyer education required',
          'Income verified against DC Area Median Income tiers',
        ],
        officialUrl: 'https://www.hud.gov/helping-americans/buying-a-home',
        officialLabel: 'HUD & DC Homebuying Guide',
      });
    } else {
      programs.push({
        id: 'dc-open-doors',
        name: 'DC Open Doors + Homestead Deduction',
        agency: 'DC Housing Finance Agency',
        jurisdiction: 'DC',
        eligibilityStatus: meetsCredit640(answers.creditBand) ? 'Likely Eligible' : 'Check Limits',
        benefitHeadline: '0% deferred loan covering your 3.5% down payment',
        plainSummary:
          'Open to first-time and repeat buyers in DC with generous borrower income limits. Pair with the DC Homestead Deduction after closing.',
        requirements: [
          'Minimum credit score 640+ for DC Open Doors',
          'Home must be located in Washington, DC (check co-op eligibility)',
          'Complete HUD-approved homebuyer education course',
        ],
        officialUrl: 'https://www.hud.gov/helping-americans/buying-a-home',
        officialLabel: 'HUD Buying a Home Guide',
      });
    }
  }

  // Always include HUD/FHA federal guidance
  programs.push({
    id: 'hud-fha',
    name: 'HUD / FHA Insured Mortgage & Counseling',
    agency: 'U.S. Dept. of Housing & Urban Development',
    jurisdiction: 'Federal',
    eligibilityStatus:
      answers.creditBand === '580_639' || answers.savingsBand === 'under_15k' || answers.savingsBand === '15k_35k'
        ? 'Likely Eligible'
        : 'Reference Option',
    benefitHeadline: '3.5% minimum down payment (580+ credit)',
    plainSummary:
      'Works across DC, Maryland, and Virginia and stacks with Virginia Housing, Maryland MMP, and DC programs. Includes free HUD-approved counseling and safety appraisal checks.',
    requirements: [
      'Minimum 580 credit score for 3.5% down payment',
      'Home must meet FHA health and safety standards (roof, heat, no peeling pre-1978 paint)',
      'Pair with an independent home inspection before closing',
    ],
    officialUrl: 'https://www.hud.gov/helping-americans/buying-a-home',
    officialLabel: 'hud.gov/helping-americans/buying-a-home',
  });

  return programs;
}

export function scoreHomeForBuyer(
  home: HomeCandidate,
  answers: SurveyAnswers,
  ratings: HomeRating[],
  allHomes: HomeCandidate[]
): { score: number; matchReason: string } {
  let score = 50;
  const reasons: string[] = [];

  // 1. Area match (keep all options open, strongly prioritize must-live state/area)
  const selectedStates = new Set(
    answers.areas
      .map((id) => DMV_AREA_OPTIONS.find((a) => a.id === id)?.state)
      .filter((s): s is 'DC' | 'MD' | 'VA' => Boolean(s))
  );
  const isMustLive = answers.locationRequirement === 'must_live' && answers.areas.length > 0;

  if (answers.areas.length === 0) {
    score += 12;
  } else if (answers.areas.includes(home.areaId)) {
    score += isMustLive ? 48 : 26;
    reasons.push(
      isMustLive
        ? `Must-live priority: ${home.address.city}, ${home.address.state}`
        : `In ${home.address.city}, ${home.address.state}`
    );
  } else if (selectedStates.has(home.address.state)) {
    score += isMustLive ? 14 : 8;
    reasons.push(`Same state (${home.address.state}) option`);
  } else {
    score -= isMustLive ? 18 : 8;
  }

  // 2. True monthly affordability match
  const payment = calculateMonthlyPayment(home, answers, 'my_savings');
  const budgetDiff = payment.totalMonthly - answers.monthlyBudget;
  if (budgetDiff <= 150 && budgetDiff >= -900) {
    score += 22;
    reasons.push('Fits your monthly budget');
  } else if (budgetDiff <= 450) {
    score += 8;
  } else if (budgetDiff > 700) {
    score -= 18;
  }

  // 3. Bedrooms match
  if (answers.minBedrooms && home.property_details.bedrooms >= answers.minBedrooms) {
    score += 12;
  } else if (answers.minBedrooms && home.property_details.bedrooms < answers.minBedrooms) {
    score -= 8;
  }

  // 4. Structure preference
  if (answers.structurePreference && answers.structurePreference !== 'open_exploring') {
    if (home.structureBucket === answers.structurePreference) {
      score += 16;
    }
  }

  // 5. Commute style
  if (answers.commuteStyle === 'metro_walkable' && home.location_and_transit.distance_to_metro_miles <= 0.6) {
    score += 12;
    reasons.push('Walkable to Metro');
  } else if (
    answers.commuteStyle === 'suburban_driveway' &&
    (home.exterior_and_parking.parking_type.toLowerCase().includes('driveway') ||
      home.exterior_and_parking.garage_spaces > 0)
  ) {
    score += 10;
    reasons.push('Private parking');
  }

  // 6. Ranked priorities overlap (rank #1 gets highest weight, descending to #6)
  const ranking: RankItemId[] =
    answers.priorityRanking && answers.priorityRanking.length > 0
      ? answers.priorityRanking
      : DEFAULT_PRIORITY_RANKING;

  ranking.forEach((rankId, index) => {
    const weight = Math.max(1, 6 - index) * 2.5;
    let matched = false;
    if (rankId === 'walkable_metro' && home.location_and_transit.distance_to_metro_miles <= 0.7) {
      matched = true;
    } else if (rankId === 'historic_brick' && home.tags.includes('historic_brick')) {
      matched = true;
    } else if (rankId === 'private_yard' && home.tags.includes('private_yard')) {
      matched = true;
    } else if (rankId === 'modern_movein' && home.tags.includes('modern_movein')) {
      matched = true;
    } else if (rankId === 'low_no_hoa' && home.financials_and_hoa.monthly_fee <= 150) {
      matched = true;
    } else if (
      rankId === 'basement_garage' &&
      (home.tags.includes('basement_income') || home.tags.includes('garage_parking'))
    ) {
      matched = true;
    }
    if (matched) {
      score += weight;
      if (index === 0) {
        const meta = RANKING_ITEMS.find((item) => item.id === rankId);
        if (meta) reasons.unshift(`Matches your #1 priority: ${meta.label.split('&')[0].trim()}`);
      }
    }
  });

  // 7. Adaptive Taste Learning from Like/Pass history
  if (ratings.length > 0) {
    const likedHomes = ratings
      .filter((r) => r.decision === 'like')
      .map((r) => allHomes.find((h) => h.listing_id === r.listingId))
      .filter((h): h is HomeCandidate => Boolean(h));

    const passedHomes = ratings
      .filter((r) => r.decision === 'pass')
      .map((r) => allHomes.find((h) => h.listing_id === r.listingId))
      .filter((h): h is HomeCandidate => Boolean(h));

    likedHomes.forEach((liked) => {
      if (liked.styleCategory === home.styleCategory) {
        score += 11;
      }
      if (liked.structureBucket === home.structureBucket) {
        score += 10;
      }
      const sharedTags = home.tags.filter((t) => liked.tags.includes(t));
      score += sharedTags.length * 6;
      if (liked.financials_and_hoa.monthly_fee === 0 && home.financials_and_hoa.monthly_fee === 0) {
        score += 6;
      }
    });

    passedHomes.forEach((passed) => {
      if (passed.styleCategory === home.styleCategory) {
        score -= 7;
      }
      if (passed.structureBucket === home.structureBucket) {
        score -= 6;
      }
    });

    if (likedHomes.length > 0) {
      const similarStyle = likedHomes.some((l) => l.styleCategory === home.styleCategory);
      const similarStructure = likedHomes.some((l) => l.structureBucket === home.structureBucket);
      if (similarStyle) {
        reasons.unshift('Similar style to homes you liked');
      } else if (similarStructure) {
        reasons.unshift('Matches the home layout you liked');
      }
    }
  }

  return {
    score,
    matchReason: reasons[0] || 'DMV option near your range',
  };
}

export function buildPreferenceSummary(
  answers: SurveyAnswers,
  ratings: HomeRating[],
  allHomes: HomeCandidate[]
): PreferenceSummary {
  const likedHomes = ratings
    .filter((r) => r.decision === 'like')
    .map((r) => allHomes.find((h) => h.listing_id === r.listingId))
    .filter((h): h is HomeCandidate => Boolean(h));

  const pool = likedHomes.length > 0 ? likedHomes : allHomes.slice(0, 3);

  // Count structures
  const structureCounts = { condo_coop: 0, townhouse_rowhouse: 0, detached_single: 0 };
  const eraCounts = { historic: 0, midcentury: 0, modern: 0, traditional: 0 };
  const tagCounts: Record<string, number> = {};
  let walkScoreSum = 0;
  let noHoaLikes = 0;

  pool.forEach((home) => {
    structureCounts[home.structureBucket] += 1;
    eraCounts[home.styleCategory] += 1;
    walkScoreSum += home.location_and_transit.walk_score;
    if (!home.financials_and_hoa.has_hoa) noHoaLikes += 1;
    home.tags.forEach((t) => {
      tagCounts[t] = (tagCounts[t] || 0) + 1;
    });
  });

  const topStructureEntry = Object.entries(structureCounts).sort((a, b) => b[1] - a[1])[0];
  const preferredStructureLabel =
    topStructureEntry[0] === 'detached_single'
      ? 'Single-Family Detached Homes'
      : topStructureEntry[0] === 'townhouse_rowhouse'
        ? 'Townhouses & Rowhouses'
        : 'Condos & Co-ops';

  const topEraEntry = Object.entries(eraCounts).sort((a, b) => b[1] - a[1])[0];
  const preferredEraLabel =
    topEraEntry[0] === 'historic'
      ? 'Historic Brick & Character'
      : topEraEntry[0] === 'midcentury'
        ? 'Mid-Century & Suburban Classic'
        : topEraEntry[0] === 'modern'
          ? 'Modern Move-In Ready'
          : 'Traditional Colonial';

  const avgWalk = Math.round(walkScoreSum / pool.length);
  const walkabilityPreference: PreferenceSummary['walkabilityPreference'] =
    avgWalk >= 80 || answers.commuteStyle === 'metro_walkable'
      ? 'High (near Metro)'
      : avgWalk >= 60
        ? 'Balanced'
        : 'Flexible (driveway/yard)';

  const maxRecommendedHoa =
    noHoaLikes >= Math.ceil(pool.length * 0.6) || answers.priorities.includes('low_no_hoa')
      ? 150
      : topStructureEntry[0] === 'condo_coop'
        ? 550
        : 250;

  const traitLabelMap: Record<PriorityTag, string> = {
    historic_brick: 'Classic brick architecture',
    private_yard: 'Private yard or outdoor space',
    basement_income: 'Finished basement flexibility',
    modern_movein: 'Move-in ready modern finishes',
    low_no_hoa: 'Low or zero HOA dues',
    garage_parking: 'Dedicated garage parking',
  };

  const sortedTags = (Object.entries(tagCounts) as [PriorityTag, number][])
    .sort((a, b) => b[1] - a[1])
    .map(([tag]) => traitLabelMap[tag]);

  const topTraits = Array.from(
    new Set([
      ...sortedTags.slice(0, 3),
      ...(walkabilityPreference === 'High (near Metro)' ? ['Walkable to Metro'] : []),
    ])
  ).slice(0, 4);

  // Gather curated, clean Zillow/Redfin search keywords prioritizing top-ranked items
  const keywordCandidates = new Set<string>();
  const ranking: RankItemId[] =
    answers.priorityRanking && answers.priorityRanking.length > 0
      ? answers.priorityRanking
      : DEFAULT_PRIORITY_RANKING;

  ranking.slice(0, 3).forEach((rankId) => {
    if (rankId === 'walkable_metro') keywordCandidates.add('walk to metro');
    if (rankId === 'historic_brick') keywordCandidates.add('brick');
    if (rankId === 'private_yard') keywordCandidates.add('fenced yard');
    if (rankId === 'modern_movein') keywordCandidates.add('updated kitchen');
    if (rankId === 'low_no_hoa') keywordCandidates.add('no HOA');
    if (rankId === 'basement_garage') keywordCandidates.add('finished basement');
  });

  likedHomes.forEach((h) => {
    h.searchKeywords.forEach((kw) => keywordCandidates.add(kw));
  });

  if (answers.commuteStyle === 'metro_walkable') keywordCandidates.add('walk to metro');

  const suggestedKeywords = Array.from(keywordCandidates).slice(0, 8);

  return {
    topTraits: topTraits.length > 0 ? topTraits : ['Balanced DMV value', 'Natural light'],
    preferredStructureLabel,
    preferredEraLabel,
    maxRecommendedHoa,
    walkabilityPreference,
    suggestedKeywords:
      suggestedKeywords.length > 0
        ? suggestedKeywords
        : ['brick', 'hardwood', 'walk to metro', 'fenced yard'],
  };
}

export function buildBuyerPersonaProfile(
  answers: SurveyAnswers,
  ratings: HomeRating[],
  allHomes: HomeCandidate[]
): BuyerPersonaProfile {
  const likedHomes = ratings
    .filter((r) => r.decision === 'like')
    .map((r) => allHomes.find((h) => h.listing_id === r.listingId))
    .filter((h): h is HomeCandidate => Boolean(h));

  const pref = buildPreferenceSummary(answers, ratings, allHomes);
  const ranking: RankItemId[] =
    answers.priorityRanking && answers.priorityRanking.length > 0
      ? answers.priorityRanking
      : DEFAULT_PRIORITY_RANKING;

  const topRank = ranking[0];
  const secondRank = ranking[1];
  const topRankMeta = RANKING_ITEMS.find((r) => r.id === topRank) || RANKING_ITEMS[0];
  const secondRankMeta = RANKING_ITEMS.find((r) => r.id === secondRank) || RANKING_ITEMS[1];

  const areaLabels = answers.areas
    .map((id) => DMV_AREA_OPTIONS.find((a) => a.id === id)?.label)
    .filter((l): l is string => Boolean(l));

  const areaPhrase =
    areaLabels.length === 0
      ? 'across DC, Maryland, and Virginia'
      : areaLabels.length === 1
        ? `in ${areaLabels[0]}`
        : `across ${areaLabels.slice(0, 2).join(' and ')}${areaLabels.length > 2 ? ' (and beyond)' : ''}`;

  const likedNeighborhoods = Array.from(new Set(likedHomes.map((h) => h.address.neighborhood))).slice(0, 2);
  const likedStyles = Array.from(new Set(likedHomes.map((h) => h.property_details.architectural_style))).slice(0, 2);

  // Pick a cute, bespoke DMV homebuyer archetype based on top ranking + structure + liked homes
  let archetypeTitle = 'The Thoughtful Potomac Nest-Builder';
  let tagline = 'Balanced, budget-savvy, and ready for a place that truly feels like yours.';

  const lovesCondo =
    pref.preferredStructureLabel.includes('Condo') || answers.structurePreference === 'condo_coop';
  const lovesTownhouse =
    pref.preferredStructureLabel.includes('Townhouse') ||
    answers.structurePreference === 'townhouse_rowhouse';
  const lovesDetached =
    pref.preferredStructureLabel.includes('Detached') ||
    answers.structurePreference === 'detached_single';

  if (lovesCondo && (topRank === 'walkable_metro' || answers.commuteStyle === 'metro_walkable')) {
    archetypeTitle = 'The Sunlit Metro Stroller';
    tagline = 'Big windows, zero lawn-mowing, and your favorite coffee spot just two blocks away.';
  } else if (lovesTownhouse && (topRank === 'historic_brick' || topRank === 'walkable_metro')) {
    archetypeTitle = 'The Porch-Front Charm Seeker';
    tagline = 'Red brick stoops, warm afternoon light, and lively neighborhood streets right outside.';
  } else if (lovesTownhouse && (topRank === 'basement_garage' || topRank === 'low_no_hoa')) {
    archetypeTitle = 'The Savvy Rowhouse Strategist';
    tagline = 'Smart about monthly dues, big on bonus space, and eyeing flexible multi-level living.';
  } else if (lovesDetached && (topRank === 'private_yard' || topRank === 'low_no_hoa')) {
    archetypeTitle = 'The Backyard Brunch Host';
    tagline = 'Sunny fenced yards, zero HOA rules, and plenty of room to spread out and entertain.';
  } else if (topRank === 'modern_movein') {
    archetypeTitle = 'The Turnkey Day-One Unpacker';
    tagline = 'Fresh kitchens, crisp modern lines, and weekends spent exploring—not renovating.';
  } else if (topRank === 'historic_brick') {
    archetypeTitle = 'The Brick & Character Collector';
    tagline = 'Drawn to original hardwood, cozy porches, and DMV homes with a story to tell.';
  } else if (topRank === 'private_yard') {
    archetypeTitle = 'The Garden-Patio Daydreamer';
    tagline = 'Looking for leafy outdoor breathing room without losing your connection to the city.';
  } else if (topRank === 'walkable_metro') {
    archetypeTitle = 'The Car-Light Neighborhood Explorer';
    tagline = 'Front-row access to Metro lines, local markets, and tree-lined evening walks.';
  }

  const chapterPhrase =
    answers.isFirstTimeBuyer === false
      ? 'For your next chapter'
      : 'As a first-time DMV homebuyer';

  const likedEcho =
    likedHomes.length > 0
      ? `The homes you gravitated toward—like ${likedStyles.join(' and ')} options in ${likedNeighborhoods.join(' & ')}—show you have a sharp eye for ${pref.preferredEraLabel.toLowerCase()} appeal.`
      : `Your survey points straight toward ${pref.preferredStructureLabel.toLowerCase()} with ${pref.preferredEraLabel.toLowerCase()} charm.`;

  const story = `${chapterPhrase} ${areaPhrase}, you put "${topRankMeta.label.toLowerCase()}" at the very top of your list, followed closely by "${secondRankMeta.label.toLowerCase()}." ${likedEcho}`;

  const bedsText = answers.minBedrooms ? `${answers.minBedrooms}+ bedrooms` : 'flexible bedroom space';
  const dreamHomeSnapshot = `A ${bedsText} ${pref.preferredStructureLabel.toLowerCase().replace(/s$/, '')} ${areaPhrase} around ${formatCurrency(answers.monthlyBudget)}/month, prioritizing ${topRankMeta.label.toLowerCase()}.`;

  const sweetSpotVibe =
    likedHomes.length > 0
      ? `${pref.preferredEraLabel} · Favorites included ${likedNeighborhoods.join(', ')}`
      : `${pref.preferredEraLabel} · ${pref.walkabilityPreference}`;

  let dmvSuperpower =
    'Knowing your comfortable monthly target upfront lets you compare HOA fees and county taxes like a pro.';
  if (answers.isFirstTimeBuyer !== false && (answers.creditBand === '680_739' || answers.creditBand === '740_plus')) {
    dmvSuperpower =
      'First-time buyer perks + strong credit unlock top assistance tiers across Virginia Housing, Maryland MMP, and DC.';
  } else if (answers.isFirstTimeBuyer !== false) {
    dmvSuperpower =
      'First-time buyer grants, deferred 0% loans, and transfer tax breaks can help keep more cash in your pocket at closing.';
  } else if (topRank === 'low_no_hoa') {
    dmvSuperpower =
      'Focusing on low or zero HOA fees channels more of every monthly payment straight into building your own equity.';
  }

  const shareableText = [
    `My Homebuyer Profile (Your Home Buying Adventure): ${archetypeTitle}`,
    `"${tagline}"`,
    ``,
    story,
    ``,
    `• #1 Must-Have: ${topRankMeta.label}`,
    `• Dream Home Snapshot: ${dreamHomeSnapshot}`,
    `• Sweet-Spot Vibe: ${sweetSpotVibe}`,
    `• My DMV Superpower: ${dmvSuperpower}`,
  ].join('\n');

  return {
    archetypeTitle,
    tagline,
    story,
    topNonNegotiable: `${topRankMeta.label} (${topRankMeta.category})`,
    sweetSpotVibe,
    dmvSuperpower,
    dreamHomeSnapshot,
    shareableText,
  };
}

export function buildReadinessAssessment(
  answers: SurveyAnswers,
  ratings: HomeRating[],
  allHomes: HomeCandidate[]
): HomebuyingReadinessAssessment {
  const estimatedRange = estimatePriceRangeFromSurvey(answers);
  const savingsMid = getSavingsMidpoint(answers.savingsBand);
  const matchedPrograms = getMatchedPrograms(answers);
  const likedHomes = ratings
    .filter((r) => r.decision === 'like')
    .map((r) => allHomes.find((h) => h.listing_id === r.listingId))
    .filter((h): h is HomeCandidate => Boolean(h));

  let score = 0;
  const pillars: ReadinessPillar[] = [];

  // 1. Credit Readiness (up to 30 pts)
  if (answers.creditBand === '740_plus') {
    score += 30;
    pillars.push({
      label: 'Credit Profile',
      status: 'Strong',
      summary:
        '740+ credit positions you for the most competitive conventional interest rates, lower mortgage insurance, and full access to DMV assistance tiers.',
    });
  } else if (answers.creditBand === '680_739') {
    score += 26;
    pillars.push({
      label: 'Credit Profile',
      status: 'Strong',
      summary:
        '680-739 credit meets Virginia Housing Plus extra 1.5% closing cost assistance, Maryland MMP, and DC Open Doors thresholds.',
    });
  } else if (answers.creditBand === '640_679') {
    score += 20;
    pillars.push({
      label: 'Credit Profile',
      status: 'On Track',
      summary:
        '640-679 credit meets typical minimums for Maryland MMP, DC Open Doors, and Virginia Housing loans. Raising above 680 can unlock extra closing help.',
    });
  } else if (answers.creditBand === '580_639') {
    score += 13;
    pillars.push({
      label: 'Credit Profile',
      status: 'Focus Area',
      summary:
        '580-639 meets HUD/FHA 3.5% down minimums. Connecting with a free HUD-approved housing counselor can help lift your score past 640 for state grants.',
    });
  } else {
    score += 15;
    pillars.push({
      label: 'Credit Profile',
      status: 'On Track',
      summary:
        'Check your three-bureau mortgage score early—640+ unlocks most DMV state assistance programs and 680+ improves closing cost options.',
    });
  }

  // 2. Down Payment & Closing Buffer (up to 30 pts)
  const targetDown35 = Math.round(estimatedRange.targetPrice * 0.035);
  const targetDown5 = Math.round(estimatedRange.targetPrice * 0.05);
  const estClosing = Math.round(estimatedRange.targetPrice * 0.03);
  const coverageRatio = savingsMid / Math.max(1, targetDown35 + estClosing);

  if (coverageRatio >= 1.25) {
    score += 30;
    pillars.push({
      label: 'Cash to Close & Reserves',
      status: 'Strong',
      summary: `Your savings comfortably cover a 5% down payment (~${formatCurrency(targetDown5)}) plus estimated DMV closing costs (~${formatCurrency(estClosing)}) with emergency cushion.`,
    });
  } else if (coverageRatio >= 0.75) {
    score += 22;
    pillars.push({
      label: 'Cash to Close & Reserves',
      status: 'On Track',
      summary: `You are close to covering 3.5% down (~${formatCurrency(targetDown35)}) plus closing costs. Pairing your savings with DMV down payment assistance can preserve cash reserves.`,
    });
  } else {
    score += 13;
    pillars.push({
      label: 'Cash to Close & Reserves',
      status: 'Focus Area',
      summary: `At a ${formatCurrency(estimatedRange.targetPrice)} target price, plan for ~${formatCurrency(targetDown35)} (3.5% down) plus closing costs. DMV grants and 0% deferred second loans can bridge this gap.`,
    });
  }

  // 3. Budget & Market Alignment (up to 25 pts)
  const budgetFittingLikes = likedHomes.filter((h) => {
    const pay = calculateMonthlyPayment(h, answers, 'my_savings');
    return pay.totalMonthly <= answers.monthlyBudget + 200;
  });

  if (likedHomes.length > 0 && budgetFittingLikes.length >= Math.ceil(likedHomes.length * 0.6)) {
    score += 25;
    pillars.push({
      label: 'Budget & Market Fit',
      status: 'Strong',
      summary: `${budgetFittingLikes.length} of your ${likedHomes.length} liked DMV homes fit comfortably near your ${formatCurrency(answers.monthlyBudget)}/month target (est. ${formatCurrency(estimatedRange.minPrice)}-${formatCurrency(estimatedRange.maxPrice)} range).`,
    });
  } else if (answers.monthlyBudget >= 2400) {
    score += 19;
    pillars.push({
      label: 'Budget & Market Fit',
      status: 'On Track',
      summary: `Your ${formatCurrency(answers.monthlyBudget)}/month target supports homes around ${formatCurrency(estimatedRange.minPrice)}-${formatCurrency(estimatedRange.maxPrice)}. Watch monthly condo/HOA fees closely as they directly affect borrowing power.`,
    });
  } else {
    score += 14;
    pillars.push({
      label: 'Budget & Market Fit',
      status: 'Focus Area',
      summary: `At ${formatCurrency(answers.monthlyBudget)}/month in the DMV, prioritizing low-HOA properties, condo/co-op opportunities, or Maryland/PG County value corridors will stretch your budget furthest.`,
    });
  }

  // 4. Search Clarity & Program Leverage (up to 15 pts)
  const likelyPrograms = matchedPrograms.filter((p) => p.eligibilityStatus === 'Likely Eligible');
  const hasClarity = answers.areas.length > 0 && likedHomes.length >= 2;
  if (hasClarity) {
    score += 15;
    pillars.push({
      label: 'Search Clarity & Assistance Fit',
      status: 'Strong',
      summary: `Clear area focus, ranked must-haves, and ${likedHomes.length} liked benchmark homes paired with ${likelyPrograms.length} likely-eligible DMV/HUD assistance options.`,
    });
  } else {
    score += 10;
    pillars.push({
      label: 'Search Clarity & Assistance Fit',
      status: 'On Track',
      summary: `You have ${matchedPrograms.length} DMV/HUD programs mapped to your areas. Exploring a few more sample homes will sharpen your Zillow and Redfin keywords even further.`,
    });
  }

  const clampedScore = Math.min(100, Math.max(40, score));
  let overallTier: HomebuyingReadinessAssessment['overallTier'] = 'Building Momentum';
  let headline =
    'You have a clear vision of what you want—focusing on credit, cash-to-close assistance, and lender education will get you pre-approval ready.';

  if (clampedScore >= 82) {
    overallTier = 'Pre-Approval Ready';
    headline =
      'Your credit, cash cushion, and monthly budget are well aligned for the DMV market. You are ready to request participating-lender pre-approvals and tour homes.';
  } else if (clampedScore >= 65) {
    overallTier = 'Strong Foundation';
    headline =
      'You are in solid shape to prepare for pre-approval. Pairing your budget with matched DMV assistance programs and completing homebuyer education will sharpen your offer.';
  }

  const nextSteps: string[] = [];
  if (answers.isFirstTimeBuyer !== false) {
    nextSteps.push(
      'Complete a free state-approved or HUD-approved homebuyer education class early—required before closing for Virginia Housing, Maryland MMP, and DC HPAP/Open Doors.'
    );
  }
  if (likelyPrograms.length > 0) {
    nextSteps.push(
      `Contact 2-3 participating lenders who offer ${likelyPrograms
        .slice(0, 2)
        .map((p) => p.name)
        .join(' and ')} to compare rates, closing costs, and exact county income limits.`
    );
  } else {
    nextSteps.push(
      'Request loan estimates from at least 2-3 local DMV lenders (including credit unions) to compare interest rates, lender fees, and PMI options.'
    );
  }
  nextSteps.push(
    'Gather 2 years of W-2s/tax returns, 30 days of pay stubs, and 2 months of bank statements so you can move quickly when the right home hits the market.'
  );
  nextSteps.push(
    'Save your pre-filtered Zillow and Redfin searches from this summary with instant alerts enabled, and compare total monthly PITI + HOA dues on every listing.'
  );
  if (answers.creditBand === '580_639' || answers.creditBand === '640_679') {
    nextSteps.push(
      'Keep credit card balances under 30% of limits and avoid opening new credit accounts before closing to boost your mortgage score tier.'
    );
  }

  return {
    overallTier,
    score: clampedScore,
    headline,
    pillars,
    nextSteps,
  };
}

export interface PortalSearchLinks {
  areaLabel: string;
  zillowUrl: string;
  redfinUrl: string;
  keywordQuery: string;
  filterChecklistText: string;
}

export function buildPortalSearchLinks(params: {
  areaId: DMVAreaId;
  maxPrice: number;
  minBeds: number;
  maxHoa: number | null;
  includeDetached: boolean;
  includeTownhouse: boolean;
  includeCondo: boolean;
  activeKeywords: string[];
}): PortalSearchLinks {
  const area = DMV_AREA_OPTIONS.find((a) => a.id === params.areaId) || DMV_AREA_OPTIONS[0];
  const minPrice = Math.max(200000, Math.round((params.maxPrice * 0.55) / 10000) * 10000);

  // Build Zillow searchQueryState JSON for accurate pre-filtered Zillow searches
  const filterState: Record<string, unknown> = {
    sort: { value: 'globalrelevanceex' },
    price: { min: minPrice, max: params.maxPrice },
    beds: { min: params.minBeds },
    sf: { value: params.includeDetached },
    tow: { value: params.includeTownhouse },
    con: { value: params.includeCondo },
    apa: { value: params.includeCondo },
    land: { value: false },
    manu: { value: false },
  };

  if (params.maxHoa !== null) {
    filterState.hoa = { max: params.maxHoa };
  }

  if (params.activeKeywords.length > 0) {
    filterState.att = { value: params.activeKeywords.slice(0, 4).join(', ') };
  }

  const searchQueryState = {
    isMapVisible: true,
    filterState,
    isListVisible: true,
  };

  const zillowUrl = `https://www.zillow.com/${area.zillowSlug}/?searchQueryState=${encodeURIComponent(
    JSON.stringify(searchQueryState)
  )}`;

  // Build clean Redfin filter URL (e.g. /filter/property-type=house+townhouse,max-price=600k,min-beds=3,hoa=200)
  const redfinParts: string[] = [];
  const rfTypes: string[] = [];
  if (params.includeDetached) rfTypes.push('house');
  if (params.includeTownhouse) rfTypes.push('townhouse');
  if (params.includeCondo) rfTypes.push('condo');
  if (rfTypes.length > 0 && rfTypes.length < 3) {
    redfinParts.push(`property-type=${rfTypes.join('+')}`);
  }
  redfinParts.push(`min-price=${Math.round(minPrice / 1000)}k`);
  redfinParts.push(`max-price=${Math.round(params.maxPrice / 1000)}k`);
  redfinParts.push(`min-beds=${params.minBeds}`);
  if (params.maxHoa !== null) {
    redfinParts.push(`hoa=${params.maxHoa}`);
  }
  if (params.activeKeywords.length > 0) {
    redfinParts.push(`remarks=${encodeURIComponent(params.activeKeywords.slice(0, 3).join(' '))}`);
  }

  const redfinUrl = `https://www.redfin.com/${area.redfinPath}/filter/${redfinParts.join(',')}`;

  const keywordQuery = params.activeKeywords.join(', ');

  const homeTypesSummary = [
    params.includeDetached ? 'Single-Family House' : null,
    params.includeTownhouse ? 'Townhouse / Rowhouse' : null,
    params.includeCondo ? 'Condo / Co-op' : null,
  ]
    .filter(Boolean)
    .join(', ');

  const filterChecklistText = [
    `Your Home Buying Adventure — Saved DMV Home Search`,
    `Area: ${area.label} (${area.examples})`,
    `Price Range: ${formatCurrency(minPrice)} – ${formatCurrency(params.maxPrice)}`,
    `Bedrooms: ${params.minBeds}+ Bedrooms`,
    `Home Types: ${homeTypesSummary || 'Any'}`,
    `Max Monthly HOA/Condo Fee: ${params.maxHoa !== null ? `${formatCurrency(params.maxHoa)}/mo` : 'Any'}`,
    `Keywords to paste into Zillow / Redfin: ${keywordQuery || 'None selected'}`,
  ].join('\n');

  return {
    areaLabel: area.label,
    zillowUrl,
    redfinUrl,
    keywordQuery,
    filterChecklistText,
  };
}

interface RawNeighborhoodProfile {
  id: string;
  name: string;
  cityState: string;
  areaId: DMVAreaId;
  typicalPriceMin: number;
  typicalPriceMax: number;
  structureFits: Array<'condo_coop' | 'townhouse_rowhouse' | 'detached_single'>;
  vibeTags: RankItemId[];
  schoolRatings: string;
  closeToHospital: string;
  numberOfPlaygrounds: string;
  metroAccess: string;
  safetyRatings: string;
  shortHook: string;
}

const DMV_NEIGHBORHOOD_PROFILES: RawNeighborhoodProfile[] = [
  {
    id: 'ballston_clarendon',
    name: 'Ballston & Clarendon',
    cityState: 'Arlington, VA',
    areaId: 'arlington_alexandria_va',
    typicalPriceMin: 390000,
    typicalPriceMax: 660000,
    structureFits: ['condo_coop', 'townhouse_rowhouse'],
    vibeTags: ['walkable_metro', 'modern_movein'],
    schoolRatings: '9/10 — Arlington Public Schools (APS)',
    closeToHospital: '1.3 mi to VHC Health (Virginia Hospital Center)',
    numberOfPlaygrounds: '10 urban parks & playgrounds (Quincy Park, Lubber Run)',
    metroAccess: 'Ballston–MU & Clarendon (Orange/Silver) · 0.3 mi avg walk',
    safetyRatings: 'A — Consistently among safest walkable urban corridors in NoVA',
    shortHook: 'Steps to Metro, cafes, and modern condos with top-rated Arlington schools.',
  },
  {
    id: 'silver_spring',
    name: 'Silver Spring & Woodside',
    cityState: 'Montgomery County, MD',
    areaId: 'montgomery_md',
    typicalPriceMin: 430000,
    typicalPriceMax: 680000,
    structureFits: ['detached_single', 'townhouse_rowhouse', 'condo_coop'],
    vibeTags: ['private_yard', 'low_no_hoa', 'walkable_metro', 'basement_garage'],
    schoolRatings: '8/10 — Montgomery County Public Schools (MCPS)',
    closeToHospital: '1.6 mi to Holy Cross Hospital',
    numberOfPlaygrounds: '12 neighborhood & Sligo Creek playgrounds',
    metroAccess: 'Silver Spring & Forest Glen (Red Line) · 0.7 mi avg',
    safetyRatings: 'B+ — Established, tree-lined residential neighborhoods',
    shortHook: 'Versatile mix of brick ramblers, yards, and Red Line access without DC prices.',
  },
  {
    id: 'del_ray',
    name: 'Del Ray & Rosemont',
    cityState: 'Alexandria, VA',
    areaId: 'arlington_alexandria_va',
    typicalPriceMin: 550000,
    typicalPriceMax: 820000,
    structureFits: ['townhouse_rowhouse', 'detached_single'],
    vibeTags: ['historic_brick', 'private_yard', 'low_no_hoa', 'walkable_metro'],
    schoolRatings: '8/10 — Alexandria City Public Schools (George Mason & Mt. Vernon)',
    closeToHospital: '2.6 mi to Inova Alexandria Hospital',
    numberOfPlaygrounds: '11 neighborhood playgrounds (Four Mile Run & Simpson Park)',
    metroAccess: 'Potomac Yard & Braddock Rd (Blue/Yellow) · 0.6 mi avg walk',
    safetyRatings: 'A- — Welcoming, village-style walkable residential blocks',
    shortHook: 'Front-porch townhomes, zero-HOA pockets, and lively Mount Vernon Ave shops.',
  },
  {
    id: 'reston_lake_anne',
    name: 'Reston & Lake Anne',
    cityState: 'Fairfax County, VA',
    areaId: 'fairfax_reston_va',
    typicalPriceMin: 325000,
    typicalPriceMax: 630000,
    structureFits: ['condo_coop', 'townhouse_rowhouse', 'detached_single'],
    vibeTags: ['private_yard', 'modern_movein', 'basement_garage'],
    schoolRatings: '8.5/10 — Fairfax County Public Schools (FCPS)',
    closeToHospital: '1.5 mi to Reston Hospital Center',
    numberOfPlaygrounds: '16+ Reston Association playgrounds, pools & 55 mi of trails',
    metroAccess: 'Wiehle–Reston East & Reston Town Center (Silver Line) · 5–8 min',
    safetyRatings: 'A — Quiet wooded clusters and well-maintained pedestrian paths',
    shortHook: 'Wooded trails, abundant playgrounds, and budget-friendly Silver Line entry points.',
  },
  {
    id: 'hyattsville_arts',
    name: 'Hyattsville Arts District',
    cityState: "Prince George's County, MD",
    areaId: 'pg_md',
    typicalPriceMin: 375000,
    typicalPriceMax: 555000,
    structureFits: ['townhouse_rowhouse', 'detached_single'],
    vibeTags: ['historic_brick', 'low_no_hoa', 'basement_garage', 'modern_movein'],
    schoolRatings: '6/10 — PGCPS (Hyattsville ES & specialty arts programs)',
    closeToHospital: '2.8 mi to Adventist HealthCare White Oak / UM Capital Region',
    numberOfPlaygrounds: '8 community playgrounds (Magruder Park & Anacostia trails)',
    metroAccess: 'Hyattsville Crossing (Green Line) · 0.8 mi avg',
    safetyRatings: 'B — Active residential pockets along a growing Route 1 arts corridor',
    shortHook: 'Strong square-footage value, garage townhomes, and local breweries & cafes.',
  },
  {
    id: 'petworth',
    name: 'Petworth',
    cityState: 'Washington, DC',
    areaId: 'dc',
    typicalPriceMin: 530000,
    typicalPriceMax: 790000,
    structureFits: ['townhouse_rowhouse', 'condo_coop'],
    vibeTags: ['historic_brick', 'walkable_metro', 'low_no_hoa', 'basement_garage'],
    schoolRatings: '6.5/10 — DCPS (strong neighborhood elementaries & charter options)',
    closeToHospital: '1.2 mi to MedStar Washington Hospital Center & Children’s National',
    numberOfPlaygrounds: '7 neighborhood playgrounds & splash parks (Upshur & Grant Circle)',
    metroAccess: 'Georgia Ave–Petworth (Green/Yellow) · 0.4 mi avg walk',
    safetyRatings: 'B- — Lively urban avenues paired with neighborly porch-front side streets',
    shortHook: 'Iconic Wardman brick rowhouses, front porches, and English basement potential.',
  },
  {
    id: 'takoma_park',
    name: 'Takoma Park',
    cityState: 'Montgomery County, MD',
    areaId: 'montgomery_md',
    typicalPriceMin: 560000,
    typicalPriceMax: 785000,
    structureFits: ['detached_single'],
    vibeTags: ['historic_brick', 'private_yard', 'low_no_hoa', 'walkable_metro'],
    schoolRatings: '8/10 — MCPS (Takoma Park & Piney Branch ES)',
    closeToHospital: '2.1 mi to Holy Cross Hospital',
    numberOfPlaygrounds: '9 shaded neighborhood playgrounds & Sligo Creek Park',
    metroAccess: 'Takoma (Red Line) · 0.6 mi avg walk',
    safetyRatings: 'A- — Tight-knit, quiet tree-canopy residential streets',
    shortHook: 'Craftsman bungalows, leafy yards, zero HOA, and a stroll to the Red Line.',
  },
  {
    id: 'bowie',
    name: 'Bowie',
    cityState: "Prince George's County, MD",
    areaId: 'pg_md',
    typicalPriceMin: 365000,
    typicalPriceMax: 540000,
    structureFits: ['detached_single', 'townhouse_rowhouse'],
    vibeTags: ['private_yard', 'low_no_hoa', 'basement_garage'],
    schoolRatings: '7/10 — PGCPS (Tulip Grove & Bowie High cluster)',
    closeToHospital: '3.4 mi to Luminis Health Doctors Community Medical Center',
    numberOfPlaygrounds: '14+ suburban parks & playgrounds (Allen Pond Park)',
    metroAccess: 'New Carrollton (Orange Line / MARC) · 12–15 min drive',
    safetyRatings: 'A- — Peaceful, family-oriented suburban subdivisions',
    shortHook: 'Detached yards, driveways, and zero-HOA homes that stretch your budget furthest.',
  },
  {
    id: 'dupont_logan',
    name: 'Dupont & Logan Circle',
    cityState: 'Washington, DC',
    areaId: 'dc',
    typicalPriceMin: 340000,
    typicalPriceMax: 625000,
    structureFits: ['condo_coop'],
    vibeTags: ['walkable_metro', 'historic_brick'],
    schoolRatings: '7/10 — DCPS (Ross Elementary & downtown cluster)',
    closeToHospital: '0.9 mi to George Washington University Hospital',
    numberOfPlaygrounds: '5 pocket parks & neighborhood playgrounds',
    metroAccess: 'Dupont Circle (Red Line) · 0.2 mi avg walk',
    safetyRatings: 'B+ — High foot traffic, well-lit avenues, and active urban blocks',
    shortHook: 'Pre-war brick condos & co-ops right on the Red Line with unbeatable walkability.',
  },
  {
    id: 'navy_yard',
    name: 'Navy Yard / Capitol Riverfront',
    cityState: 'Washington, DC',
    areaId: 'dc',
    typicalPriceMin: 415000,
    typicalPriceMax: 650000,
    structureFits: ['condo_coop'],
    vibeTags: ['walkable_metro', 'modern_movein', 'basement_garage'],
    schoolRatings: '6/10 — DCPS (Van Ness Elementary & Capitol Hill options)',
    closeToHospital: '2.4 mi to MedStar Washington Hospital Center',
    numberOfPlaygrounds: '6 waterfront parks & playgrounds (Yards Park, Canal Park)',
    metroAccess: 'Navy Yard–Ballpark (Green Line) · 0.3 mi avg walk',
    safetyRatings: 'B — Bustling riverfront core with active neighborhood patrols',
    shortHook: 'Turnkey modern lofts, garage parking, river trails, and instant Green Line access.',
  },
];

export function buildStructuredHomebuyerSummary(
  answers: SurveyAnswers,
  ratings: HomeRating[],
  allHomes: HomeCandidate[]
): StructuredHomebuyerSummary {
  const estimatedRange = estimatePriceRangeFromSurvey(answers);
  const savingsMid = getSavingsMidpoint(answers.savingsBand);
  const pref = buildPreferenceSummary(answers, ratings, allHomes);
  const buyerProfile = buildBuyerPersonaProfile(answers, ratings, allHomes);

  const likedHomes = ratings
    .filter((r) => r.decision === 'like')
    .map((r) => allHomes.find((h) => h.listing_id === r.listingId))
    .filter((h): h is HomeCandidate => Boolean(h));

  // 1. FINANCIAL SUMMARY
  const assumedRate = getAssumedInterestRate(answers.creditBand, answers.creditBand === '580_639');
  const usableDown = Math.min(savingsMid * 0.78, estimatedRange.targetPrice * 0.2);
  const estDownPct = Math.min(
    20,
    Math.max(3.5, Math.round((usableDown / Math.max(1, estimatedRange.targetPrice)) * 1000) / 10)
  );
  const estDownDollars = Math.round((estimatedRange.targetPrice * estDownPct) / 100);

  const monthlyLow = Math.max(1500, Math.round((answers.monthlyBudget * 0.82) / 50) * 50);
  const monthlyHigh = Math.round((answers.monthlyBudget * 1.04) / 50) * 50;

  const selectedStates = new Set<'DC' | 'MD' | 'VA'>();
  answers.areas.forEach((aId) => {
    const found = DMV_AREA_OPTIONS.find((a) => a.id === aId);
    if (found) selectedStates.add(found.state);
  });
  if (selectedStates.size === 0) {
    selectedStates.add('DC');
    selectedStates.add('MD');
    selectedStates.add('VA');
  }

  const taxNotes: string[] = [];
  if (selectedStates.has('DC')) {
    taxNotes.push('DC (~0.85%/yr, lowered by Homestead Deduction)');
  }
  if (selectedStates.has('MD')) {
    taxNotes.push('MD (~1.04% Montgomery / ~1.35% PG County)');
  }
  if (selectedStates.has('VA')) {
    taxNotes.push('VA (~1.03% Arlington / ~1.12% Fairfax & Alexandria)');
  }

  const closingLow = Math.round(estimatedRange.minPrice * 0.025);
  const closingHigh = Math.round(estimatedRange.targetPrice * 0.04);

  const transferTaxBonus =
    answers.isFirstTimeBuyer !== false
      ? ' First-time buyers may qualify for MD state transfer tax exemptions or DC reduced recordation tax.'
      : '';

  const estTaxMonthly = Math.round((estimatedRange.targetPrice * 0.0105) / 12);
  const estInsMonthly = Math.round(
    (estimatedRange.targetPrice * (pref.preferredStructureLabel.includes('Condo') ? 0.0014 : 0.0025)) /
      12
  );
  const estPmiMonthly =
    estDownPct < 20
      ? Math.round(((estimatedRange.targetPrice - estDownDollars) * 0.0058) / 12)
      : 0;

  const otherFeesAndTaxes: Array<{ label: string; detail: string }> = [
    {
      label: 'Closing Costs & Transfer/Recordation Taxes',
      detail: `Plan for ~2.5%–4% (${formatCurrency(closingLow)}–${formatCurrency(closingHigh)}) for lender fees, title insurance, appraisal, and local transfer/recordation taxes.${transferTaxBonus}`,
    },
    {
      label: 'Local DMV Property Taxes',
      detail: `Estimated ~${formatCurrency(estTaxMonthly)}/mo at your target price across ${taxNotes.join('; ')}.`,
    },
    {
      label: 'HOA / Condo / Co-op Dues',
      detail:
        pref.maxRecommendedHoa && pref.maxRecommendedHoa <= 150
          ? `Targeting $0–${formatCurrency(pref.maxRecommendedHoa)}/mo (fee-simple rowhomes & detached houses keep dues minimal).`
          : `Budget ~$250–${formatCurrency(pref.maxRecommendedHoa || 550)}/mo for condos/co-ops or amenity-rich townhome communities.`,
    },
    {
      label: estDownPct < 20 ? 'Homeowners Insurance & Mortgage Insurance (PMI/MIP)' : 'Homeowners Insurance & Maintenance Reserve',
      detail:
        estDownPct < 20
          ? `~${formatCurrency(estInsMonthly)}/mo homeowners insurance plus ~${formatCurrency(estPmiMonthly)}/mo PMI/MIP while putting under 20% down.`
          : `~${formatCurrency(estInsMonthly)}/mo homeowners insurance (20%+ down avoids monthly PMI). Keep 1%/yr set aside for upkeep.`,
    },
  ];

  // 2. HOME CHARACTERISTICS
  const ranking: RankItemId[] =
    answers.priorityRanking && answers.priorityRanking.length > 0
      ? answers.priorityRanking
      : DEFAULT_PRIORITY_RANKING;

  const rankedLabels = ranking
    .slice(0, 4)
    .map((id) => RANKING_ITEMS.find((item) => item.id === id)?.label)
    .filter((l): l is string => Boolean(l));

  const keyFeaturesDesired = Array.from(
    new Set([
      ...rankedLabels,
      answers.minBedrooms ? `${answers.minBedrooms}+ bedrooms` : 'Flexible bedroom layout',
      pref.preferredStructureLabel,
      ...pref.topTraits.slice(0, 2),
    ])
  ).slice(0, 6);

  const watchOuts: string[] = [];
  if (
    ranking.slice(0, 3).includes('historic_brick') ||
    pref.preferredEraLabel.toLowerCase().includes('historic') ||
    likedHomes.some((h) => h.property_details.year_built < 1978)
  ) {
    watchOuts.push(
      'Older DMV brick & pre-1978 homes: inspect roof age, galvanized/cast-iron plumbing, electrical panel capacity, and peeling paint (especially for FHA loans).'
    );
  }
  if (
    pref.preferredStructureLabel.includes('Condo') ||
    answers.structurePreference === 'condo_coop' ||
    likedHomes.some((h) => h.structureBucket === 'condo_coop')
  ) {
    watchOuts.push(
      'Condo & co-op buildings: review reserve studies, recent HOA fee increases, special assessments, and FHA/lender warrantability before waiving contingencies.'
    );
  }
  if (
    ranking.slice(0, 3).includes('basement_garage') ||
    answers.priorities.includes('basement_income')
  ) {
    watchOuts.push(
      'Finished basements: check drainage/waterproofing history, radon levels, and legal egress windows if using the lower level as a bedroom or rental suite.'
    );
  }
  if (ranking.slice(0, 3).includes('low_no_hoa') || answers.priorities.includes('low_no_hoa')) {
    watchOuts.push(
      'Low or zero HOA homes: you save on monthly dues, so budget ~1% of home value per year for roof, HVAC, and exterior masonry upkeep.'
    );
  }
  if (answers.creditBand === '580_639' || answers.creditBand === '640_679' || savingsMid <= 35000) {
    watchOuts.push(
      'Assistance caps & inspection standards: confirm county income/sales-price ceilings with a participating lender early, and remember FHA appraisals check basic health & safety.'
    );
  }
  if (watchOuts.length < 3) {
    watchOuts.push(
      'Total monthly payment drift: rising DMV property assessments and insurance renewals can nudge your escrow payment up each year—leave a monthly cushion.'
    );
  }
  if (watchOuts.length < 4) {
    watchOuts.push(
      'Independent home inspection: never skip a licensed inspection (and sewer scope on mature tree-lined streets) even in competitive DMV neighborhoods.'
    );
  }

  // 3. NEIGHBORHOOD BREAKDOWN (Score all 10 based on finances + profile match)
  const likedAreaIds = new Set(likedHomes.map((h) => h.areaId));
  const likedNeighborhoodNames = likedHomes.map((h) => h.address.neighborhood.toLowerCase());

  const scoredNeighborhoods: NeighborhoodMatchProfile[] = DMV_NEIGHBORHOOD_PROFILES.map((n) => {
    let score = 56;
    const midpoint = (n.typicalPriceMin + n.typicalPriceMax) / 2;
    const budgetTarget = estimatedRange.targetPrice;

    // Primary factor: Financial feasibility
    let financeFitLabel: NeighborhoodMatchProfile['financeFitLabel'] = 'Fits Your Budget';
    if (budgetTarget >= n.typicalPriceMin && budgetTarget <= n.typicalPriceMax) {
      score += 24;
      financeFitLabel =
        budgetTarget >= midpoint ? 'Fits Your Budget' : 'Condo / Townhome Fit';
    } else if (budgetTarget > n.typicalPriceMax) {
      score += 18;
      financeFitLabel = 'Great Value';
    } else if (estimatedRange.maxPrice >= n.typicalPriceMin) {
      score += 10;
      financeFitLabel = 'Condo / Townhome Fit';
    } else {
      const gapPct = (n.typicalPriceMin - estimatedRange.maxPrice) / Math.max(1, estimatedRange.maxPrice);
      score -= Math.min(28, Math.round(gapPct * 70));
      financeFitLabel = 'Upper Budget Stretch';
    }

    // Selected DMV area & must-live requirement priority (all options stay open)
    const isMustLive = answers.locationRequirement === 'must_live' && answers.areas.length > 0;
    const neighborhoodState = DMV_AREA_OPTIONS.find((a) => a.id === n.areaId)?.state;
    if (answers.areas.length === 0) {
      score += 8;
    } else if (answers.areas.includes(n.areaId)) {
      score += isMustLive ? 34 : 16;
    } else if (neighborhoodState && selectedStates.has(neighborhoodState)) {
      score += isMustLive ? 10 : 5;
    } else {
      score -= isMustLive ? 14 : 5;
    }

    // Structure preference match
    if (
      answers.structurePreference &&
      answers.structurePreference !== 'open_exploring' &&
      n.structureFits.includes(answers.structurePreference)
    ) {
      score += 8;
    }

    // Top 3 ranked priorities overlap
    ranking.slice(0, 3).forEach((rankId, idx) => {
      if (n.vibeTags.includes(rankId)) {
        score += (3 - idx) * 3;
      }
    });

    // Commute style match
    if (answers.commuteStyle === 'metro_walkable' && n.vibeTags.includes('walkable_metro')) {
      score += 6;
    } else if (
      answers.commuteStyle === 'suburban_driveway' &&
      (n.vibeTags.includes('private_yard') || n.vibeTags.includes('basement_garage'))
    ) {
      score += 6;
    }

    // Echo liked homes
    if (likedAreaIds.has(n.areaId)) {
      score += 4;
    }
    if (
      likedNeighborhoodNames.some(
        (ln) => n.name.toLowerCase().includes(ln) || ln.includes(n.name.split(' ')[0].toLowerCase())
      )
    ) {
      score += 6;
    }

    const clampedMatch = Math.max(58, Math.min(98, Math.round(score)));

    return {
      id: n.id,
      name: n.name,
      cityState: n.cityState,
      areaId: n.areaId,
      typicalPriceMin: n.typicalPriceMin,
      typicalPriceMax: n.typicalPriceMax,
      priceRangeLabel: `${formatCurrency(n.typicalPriceMin)} – ${formatCurrency(n.typicalPriceMax)}`,
      matchScore: clampedMatch,
      financeFitLabel,
      whyItMatches: n.shortHook,
      schoolRatings: n.schoolRatings,
      closeToHospital: n.closeToHospital,
      numberOfPlaygrounds: n.numberOfPlaygrounds,
      metroAccess: n.metroAccess,
      safetyRatings: n.safetyRatings,
    };
  }).sort((a, b) => b.matchScore - a.matchScore);

  const topNeighborhoods = scoredNeighborhoods.slice(0, 3);
  const moreNeighborhoods = scoredNeighborhoods
    .slice(3)
    .sort((a, b) => {
      // Order "more neighborhoods" by financial proximity to buyer's target price first, then profile match
      const aMid = (a.typicalPriceMin + a.typicalPriceMax) / 2;
      const bMid = (b.typicalPriceMin + b.typicalPriceMax) / 2;
      const aDiff = Math.abs(aMid - estimatedRange.targetPrice);
      const bDiff = Math.abs(bMid - estimatedRange.targetPrice);
      if (Math.abs(aDiff - bDiff) > 45000) return aDiff - bDiff;
      return b.matchScore - a.matchScore;
    });

  return {
    financialSummary: {
      totalCostFeasible: `${formatCurrency(estimatedRange.minPrice)} – ${formatCurrency(estimatedRange.maxPrice)}`,
      targetPriceLabel: `Sweet spot ~${formatCurrency(estimatedRange.targetPrice)}`,
      downPaymentNote: `Est. ${estDownPct}% down (~${formatCurrency(estDownDollars)}) based on your savings band, reserving cash for closing costs.`,
      expectedMonthlyRange: `${formatCurrency(monthlyLow)} – ${formatCurrency(monthlyHigh)} / mo`,
      monthlyRangeNote: `All-in monthly estimate (principal & interest at ~${assumedRate.toFixed(2)}%, taxes, insurance, and typical HOA/PMI) anchored to your ${formatCurrency(answers.monthlyBudget)}/mo comfort goal.`,
      otherFeesAndTaxes,
    },
    homeCharacteristics: {
      generalDescription: `${buyerProfile.story} ${buyerProfile.dreamHomeSnapshot}`,
      keyFeaturesDesired,
      thingsToWatchOutFor: watchOuts.slice(0, 4),
    },
    topNeighborhoods,
    moreNeighborhoods,
  };
}

