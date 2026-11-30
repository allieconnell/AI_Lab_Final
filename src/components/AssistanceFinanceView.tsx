import React, { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, ExternalLink, RotateCcw } from 'lucide-react';
import { DMV_AREA_OPTIONS } from '../data/dmvData';
import { CreditBand, DMVAreaId, SurveyAnswers } from '../types/homebuying';
import {
  estimatePriceRangeFromSurvey,
  formatCurrency,
  getAssumedInterestRate,
  getMatchedPrograms,
  getSavingsMidpoint,
} from '../utils/homebuyingEngine';

interface AssistanceFinanceViewProps {
  answers: SurveyAnswers;
  onUpdateAnswers: (patch: Partial<SurveyAnswers>) => void;
  onGoToNeighborhoodQuiz: () => void;
  onBackToSearchKit: () => void;
}

type StateCode = 'DC' | 'MD' | 'VA';
type ChartTab = 'monthly' | 'rate_curve' | 'cash_close';

const STATE_TAX_RATES: Record<StateCode, { label: string; taxRate: number; closingPct: number }> = {
  DC: { label: 'Washington, DC', taxRate: 0.0085, closingPct: 0.032 },
  MD: { label: 'Maryland', taxRate: 0.0112, closingPct: 0.035 },
  VA: { label: 'Virginia', taxRate: 0.0103, closingPct: 0.028 },
};

const CREDIT_PILLS: { id: CreditBand; label: string }[] = [
  { id: '580_639', label: '580–639' },
  { id: '640_679', label: '640–679' },
  { id: '680_739', label: '680–739' },
  { id: '740_plus', label: '740+' },
];

function computeMonthlyPI(loanAmount: number, annualRatePct: number): number {
  if (loanAmount <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  const n = 360;
  if (r <= 0) return Math.round(loanAmount / n);
  return Math.round((loanAmount * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1));
}

function getInitialStateFromAnswers(areas: DMVAreaId[]): StateCode {
  if (areas.length > 0) {
    const first = DMV_AREA_OPTIONS.find((a) => a.id === areas[0]);
    if (first) return first.state;
  }
  return 'VA';
}

export const AssistanceFinanceView: React.FC<AssistanceFinanceViewProps> = ({
  answers,
  onUpdateAnswers,
  onGoToNeighborhoodQuiz,
  onBackToSearchKit,
}) => {
  const estimatedRange = useMemo(() => estimatePriceRangeFromSurvey(answers), [answers]);
  const initialCredit: CreditBand = answers.creditBand || '680_739';
  const initialFirstTime = answers.isFirstTimeBuyer !== false;
  const initialState = getInitialStateFromAnswers(answers.areas);

  const initialDownPct = useMemo(() => {
    const savings = getSavingsMidpoint(answers.savingsBand);
    const rawPct = ((savings * 0.75) / Math.max(1, estimatedRange.targetPrice)) * 100;
    const clamped = Math.min(20, Math.max(3.5, Math.round(rawPct * 2) / 2));
    return clamped;
  }, [answers.savingsBand, estimatedRange.targetPrice]);

  const [homePrice, setHomePrice] = useState<number>(estimatedRange.targetPrice);
  const [downPct, setDownPct] = useState<number>(initialDownPct);
  const [interestRate, setInterestRate] = useState<number>(
    getAssumedInterestRate(initialCredit, initialCredit === '580_639')
  );
  const [monthlyHoa, setMonthlyHoa] = useState<number>(175);
  const [selectedState, setSelectedState] = useState<StateCode>(initialState);
  const [isFirstTime, setIsFirstTime] = useState<boolean>(initialFirstTime);
  const [creditBand, setCreditBand] = useState<CreditBand>(initialCredit);
  const [applyAssistance, setApplyAssistance] = useState<boolean>(true);
  const [chartTab, setChartTab] = useState<ChartTab>('monthly');
  const [openPriceDown, setOpenPriceDown] = useState<boolean>(false);
  const [openRateHoa, setOpenRateHoa] = useState<boolean>(false);
  const [openQualifiers, setOpenQualifiers] = useState<boolean>(false);

  const handleSelectCredit = (nextCredit: CreditBand) => {
    setCreditBand(nextCredit);
    setInterestRate(getAssumedInterestRate(nextCredit, nextCredit === '580_639'));
    onUpdateAnswers({ creditBand: nextCredit });
  };

  const handleToggleFirstTime = (val: boolean) => {
    setIsFirstTime(val);
    onUpdateAnswers({ isFirstTimeBuyer: val });
  };

  const handleResetCalculator = () => {
    setHomePrice(estimatedRange.targetPrice);
    setDownPct(initialDownPct);
    setInterestRate(getAssumedInterestRate(initialCredit, initialCredit === '580_639'));
    setMonthlyHoa(175);
    setSelectedState(initialState);
    setIsFirstTime(initialFirstTime);
    setCreditBand(initialCredit);
    setApplyAssistance(true);
  };

  // Calculate live assistance benefit based on DMV rules
  const assistanceScenario = useMemo(() => {
    const meets640 = creditBand !== '580_639';
    const meets680 = creditBand === '680_739' || creditBand === '740_plus';

    if (selectedState === 'VA') {
      if (isFirstTime && (answers.incomeBand === 'under_95k' || answers.incomeBand === '95k_135k')) {
        return {
          programLabel: 'Virginia Housing DPA Grant (2.5% gift)',
          cashReduction: Math.round(homePrice * 0.025),
          extraMonthlySecondLoan: 0,
          eligible: true,
          note: 'Grant never needs to be repaid when paired with a Virginia Housing FHA Bond loan.',
        };
      }
      const pct = meets680 ? 0.05 : 0.035;
      const bonusClosing = meets680 ? Math.round(homePrice * 0.015) : 0;
      const secondLoanAmount = Math.round(homePrice * pct) + bonusClosing;
      return {
        programLabel: meets680
          ? 'Virginia Housing Plus Second (5% + 1.5% closing)'
          : 'Virginia Housing Plus Second (3.5%–5% loan)',
        cashReduction: meets640 ? secondLoanAmount : 0,
        extraMonthlySecondLoan: meets640 ? computeMonthlyPI(secondLoanAmount, interestRate) : 0,
        eligible: meets640,
        note: meets640
          ? 'Lowers cash needed at closing by rolling down payment help into a fixed 30-year second loan.'
          : 'Requires 640+ credit for Plus Second; 580–639 qualifies for standard 3.5% FHA financing.',
      };
    }

    if (selectedState === 'MD') {
      const mmpAmount = Math.round(homePrice * 0.04);
      const transferTaxSavings = isFirstTime ? Math.round(homePrice * 0.0025) : 0;
      return {
        programLabel: isFirstTime
          ? 'Maryland 1st Time Advantage (4% 0% deferred + tax break)'
          : 'Maryland Flex Loan (4% 0% deferred)',
        cashReduction: meets640 ? mmpAmount + transferTaxSavings : 0,
        extraMonthlySecondLoan: 0,
        eligible: meets640,
        note: meets640
          ? '0% interest deferred second lien with $0 monthly payment, plus MD first-time buyer transfer tax savings.'
          : 'Maryland MMP typically requires 640+ credit; FHA 3.5% down remains available at 580+.',
      };
    }

    // DC
    const dcAmount = isFirstTime && (answers.incomeBand === 'under_95k' || answers.incomeBand === '95k_135k')
      ? Math.min(45000, Math.round(homePrice * 0.07))
      : Math.round(homePrice * 0.035);
    const eligible = isFirstTime || meets640;
    return {
      programLabel:
        isFirstTime && (answers.incomeBand === 'under_95k' || answers.incomeBand === '95k_135k')
          ? 'DC HPAP Gap Assistance + Homestead Deduction'
          : 'DC Open Doors (3.5% 0% deferred) + Homestead',
      cashReduction: eligible ? dcAmount : 0,
      extraMonthlySecondLoan: 0,
      eligible,
      note: eligible
        ? 'Deferred 0% down payment help plus DC Homestead Deduction lowers annual property tax.'
        : 'DC Open Doors typically requires 640+ credit.',
    };
  }, [selectedState, isFirstTime, creditBand, homePrice, interestRate, answers.incomeBand]);

  // Core monthly & cash-to-close math
  const finance = useMemo(() => {
    const stateMeta = STATE_TAX_RATES[selectedState];
    const downDollars = Math.round((homePrice * downPct) / 100);
    const loanAmount = Math.max(0, homePrice - downDollars);
    const principalAndInterest = computeMonthlyPI(loanAmount, interestRate);

    // DC Homestead Deduction trims ~$87k off taxable value for owner-occupants
    const taxableValue = selectedState === 'DC' ? Math.max(0, homePrice - 87000) : homePrice;
    const propertyTax = Math.round((taxableValue * stateMeta.taxRate) / 12);
    const homeInsurance = Math.round((homePrice * 0.0024) / 12);

    let pmi = 0;
    if (downPct < 20) {
      const pmiRate = creditBand === '740_plus' ? 0.0045 : creditBand === '580_639' ? 0.0058 : 0.0062;
      pmi = Math.round((loanAmount * pmiRate) / 12);
    }

    const secondLoanMonthly =
      applyAssistance && assistanceScenario.eligible ? assistanceScenario.extraMonthlySecondLoan : 0;

    const totalMonthly =
      principalAndInterest + propertyTax + homeInsurance + monthlyHoa + pmi + secondLoanMonthly;

    const estClosingCosts = Math.round(homePrice * stateMeta.closingPct);
    const cashWithoutAssistance = downDollars + estClosingCosts;
    const appliedCredit =
      applyAssistance && assistanceScenario.eligible ? assistanceScenario.cashReduction : 0;
    const cashWithAssistance = Math.max(2500, cashWithoutAssistance - appliedCredit);

    return {
      downDollars,
      loanAmount,
      principalAndInterest,
      propertyTax,
      homeInsurance,
      pmi,
      secondLoanMonthly,
      totalMonthly,
      estClosingCosts,
      cashWithoutAssistance,
      cashWithAssistance,
      appliedCredit,
    };
  }, [
    homePrice,
    downPct,
    interestRate,
    monthlyHoa,
    selectedState,
    creditBand,
    applyAssistance,
    assistanceScenario,
  ]);

  // Interactive curve points: how monthly payment changes across mortgage rates (5.0% to 8.0%)
  const rateCurvePoints = useMemo(() => {
    const rates = [5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0];
    const fixedNonPI =
      finance.propertyTax +
      finance.homeInsurance +
      monthlyHoa +
      finance.pmi +
      finance.secondLoanMonthly;
    return rates.map((r) => ({
      rate: r,
      monthly: computeMonthlyPI(finance.loanAmount, r) + fixedNonPI,
    }));
  }, [finance, monthlyHoa]);

  const effectiveAnswers: SurveyAnswers = useMemo(
    () => ({
      ...answers,
      isFirstTimeBuyer: isFirstTime,
      creditBand,
    }),
    [answers, isFirstTime, creditBand]
  );

  const matchedPrograms = useMemo(
    () => getMatchedPrograms(effectiveAnswers, [selectedState]),
    [effectiveAnswers, selectedState]
  );

  const budgetDiff = finance.totalMonthly - answers.monthlyBudget;
  const fitsBudget = budgetDiff <= 150;

  const breakdownBars = [
    {
      label: 'Principal & Interest',
      amount: finance.principalAndInterest + finance.secondLoanMonthly,
      color: '#3A2B6D',
    },
    { label: 'Property Tax', amount: finance.propertyTax, color: '#31A0B3' },
    { label: 'HOA / Condo Fee', amount: monthlyHoa, color: '#269789' },
    { label: 'Home Insurance', amount: finance.homeInsurance, color: '#EEBC8E' },
    { label: 'Mortgage Insurance (PMI)', amount: finance.pmi, color: '#CE4C6D' },
  ].filter((item) => item.amount > 0);

  // SVG Rate Curve geometry
  const svgW = 540;
  const svgH = 220;
  const padL = 62;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const curveValues = [...rateCurvePoints.map((p) => p.monthly), answers.monthlyBudget, finance.totalMonthly];
  const minVal = Math.max(0, Math.floor((Math.min(...curveValues) - 300) / 250) * 250);
  const maxVal = Math.ceil((Math.max(...curveValues) + 300) / 250) * 250;
  const valSpan = Math.max(500, maxVal - minVal);

  const xForRate = (r: number) => padL + ((Math.min(8.0, Math.max(5.0, r)) - 5.0) / 3.0) * plotW;
  const yForMonthly = (m: number) => padT + plotH - ((m - minVal) / valSpan) * plotH;

  const polylinePoints = rateCurvePoints
    .map((pt) => `${xForRate(pt.rate).toFixed(1)},${yForMonthly(pt.monthly).toFixed(1)}`)
    .join(' ');
  const activeDotX = xForRate(interestRate);
  const activeDotY = yForMonthly(finance.totalMonthly);
  const budgetLineY = yForMonthly(answers.monthlyBudget);

  return (
    <section className="max-w-6xl mx-auto px-6 py-10 md:py-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-7 border-b border-[#CFC9DB]">
        <div>
          <p className="text-sm font-semibold text-[#196F65] mb-2">
            Interactive DMV Payment &amp; Assistance Sandbox
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-[#3A2B6D]">
            Investigate Assistance &amp; Finance Options
          </h1>
          <p className="mt-2 text-base text-[#3E3757] max-w-2xl">
            Slide your down payment, interest rate, home price, and assistance qualifiers to watch your monthly payment and cash needed at closing update live.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleResetCalculator}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#3A2B6D]/35 bg-[#FFFFFF] text-sm font-semibold text-[#3A2B6D] hover:border-[#3A2B6D] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to My Survey
          </button>
          <button
            type="button"
            onClick={onBackToSearchKit}
            className="px-4 py-2.5 rounded-xl border border-[#3A2B6D]/35 bg-[#FFFFFF] text-sm font-semibold text-[#3A2B6D] hover:border-[#3A2B6D] transition-colors whitespace-nowrap"
          >
            Back to Search Kit
          </button>
        </div>
      </div>

      {/* Interactive Calculator & Live Graph */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Simple Dropdown-Organized Controls */}
        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#CFC9DB] rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#3A2B6D]">
              Adjust Your Numbers
            </h2>
            <p className="mt-1 text-sm text-[#3E3757]">
              Open any dropdown below to tweak values and watch your graph update live.
            </p>
          </div>

          {/* Dropdown 1: Home Price & Down Payment */}
          <div className="rounded-xl border border-[#CFC9DB] bg-[#FBF8F4] overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenPriceDown((prev) => !prev)}
              aria-expanded={openPriceDown}
              className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#EEBC8E]/15 transition-colors"
            >
              <div>
                <span className="font-display text-base font-bold text-[#3A2B6D] block">
                  Home Price &amp; Down Payment
                </span>
                <span className="text-sm font-mono font-medium text-[#3E3757] tabular-nums">
                  {formatCurrency(homePrice)} · {downPct}% ({formatCurrency(finance.downDollars)})
                </span>
              </div>
              {openPriceDown ? (
                <ChevronUp className="w-4 h-4 text-[#B03656] shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#B03656] shrink-0" />
              )}
            </button>

            {openPriceDown && (
              <div className="px-4 pb-4 pt-3 bg-[#FFFFFF] border-t border-[#E0DAE8] space-y-5">
                {/* Home Price */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <label htmlFor="fin-price" className="font-bold text-[#3A2B6D]">
                      Home Price
                    </label>
                    <span className="font-mono text-base font-bold text-[#1B1633] tabular-nums">
                      {formatCurrency(homePrice)}
                    </span>
                  </div>
                  <input
                    id="fin-price"
                    type="range"
                    min={250000}
                    max={950000}
                    step={10000}
                    value={homePrice}
                    onChange={(e) => setHomePrice(Number(e.target.value))}
                    className="mt-2.5 w-full folio-slider"
                  />
                </div>

                {/* Down Payment % */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <label htmlFor="fin-down" className="font-bold text-[#3A2B6D]">
                      Down Payment
                    </label>
                    <span className="font-mono text-base font-bold text-[#196F65] tabular-nums">
                      {downPct}% ({formatCurrency(finance.downDollars)})
                    </span>
                  </div>
                  <input
                    id="fin-down"
                    type="range"
                    min={3}
                    max={25}
                    step={0.5}
                    value={downPct}
                    onChange={(e) => setDownPct(Number(e.target.value))}
                    className="mt-2.5 w-full folio-slider"
                  />
                  <p className="mt-1 text-sm text-[#3E3757]">
                    {downPct >= 20
                      ? '20%+ down removes monthly PMI.'
                      : 'Under 20% includes estimated monthly mortgage insurance (PMI/MIP).'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Dropdown 2: Mortgage Rate & Monthly HOA */}
          <div className="rounded-xl border border-[#CFC9DB] bg-[#FBF8F4] overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenRateHoa((prev) => !prev)}
              aria-expanded={openRateHoa}
              className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#EEBC8E]/15 transition-colors"
            >
              <div>
                <span className="font-display text-base font-bold text-[#3A2B6D] block">
                  Mortgage Rate &amp; HOA Fee
                </span>
                <span className="text-sm font-mono font-medium text-[#3E3757] tabular-nums">
                  {interestRate.toFixed(2)}% rate · {formatCurrency(monthlyHoa)}/mo HOA
                </span>
              </div>
              {openRateHoa ? (
                <ChevronUp className="w-4 h-4 text-[#B03656] shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#B03656] shrink-0" />
              )}
            </button>

            {openRateHoa && (
              <div className="px-4 pb-4 pt-3 bg-[#FFFFFF] border-t border-[#E0DAE8] space-y-5">
                {/* Mortgage Rate */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <label htmlFor="fin-rate" className="font-bold text-[#3A2B6D]">
                      Mortgage Rate (30-Yr Fixed)
                    </label>
                    <span className="font-mono text-base font-bold text-[#B03656] tabular-nums">
                      {interestRate.toFixed(2)}%
                    </span>
                  </div>
                  <input
                    id="fin-rate"
                    type="range"
                    min={4.5}
                    max={8.5}
                    step={0.125}
                    value={interestRate}
                    onChange={(e) => setInterestRate(Number(e.target.value))}
                    className="mt-2.5 w-full folio-slider"
                  />
                </div>

                {/* Monthly HOA */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <label htmlFor="fin-hoa" className="font-bold text-[#3A2B6D]">
                      Monthly HOA / Condo Fee
                    </label>
                    <span className="font-mono text-base font-bold text-[#1B1633] tabular-nums">
                      {formatCurrency(monthlyHoa)}/mo
                    </span>
                  </div>
                  <input
                    id="fin-hoa"
                    type="range"
                    min={0}
                    max={900}
                    step={25}
                    value={monthlyHoa}
                    onChange={(e) => setMonthlyHoa(Number(e.target.value))}
                    className="mt-2.5 w-full folio-slider"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Dropdown 3: Home Assistance Qualifiers */}
          <div className="rounded-xl border border-[#CFC9DB] bg-[#FBF8F4] overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenQualifiers((prev) => !prev)}
              aria-expanded={openQualifiers}
              className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#EEBC8E]/15 transition-colors"
            >
              <div>
                <span className="font-display text-base font-bold text-[#3A2B6D] block">
                  Home Assistance Qualifiers
                </span>
                <span className="text-sm font-medium text-[#3E3757]">
                  {selectedState} · {isFirstTime ? 'First-Time' : 'Repeat'} ·{' '}
                  {CREDIT_PILLS.find((c) => c.id === creditBand)?.label || '680–739'}
                </span>
              </div>
              {openQualifiers ? (
                <ChevronUp className="w-4 h-4 text-[#B03656] shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#B03656] shrink-0" />
              )}
            </button>

            {openQualifiers && (
              <div className="px-4 pb-4 pt-3 bg-[#FFFFFF] border-t border-[#E0DAE8] space-y-4">
                {/* Jurisdiction */}
                <div>
                  <div className="text-sm font-semibold text-[#3E3757] mb-2">Where are you buying?</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['DC', 'MD', 'VA'] as StateCode[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setSelectedState(st)}
                        className={`py-2 px-3 rounded-xl border text-sm font-bold transition-colors ${
                          selectedState === st
                            ? 'bg-[#3A2B6D] text-white border-[#3A2B6D]'
                            : 'bg-[#FBF8F4] text-[#1B1633] border-[#CFC9DB] hover:border-[#3A2B6D]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {/* First-Time Buyer */}
                <div>
                  <div className="text-sm font-semibold text-[#3E3757] mb-2">First-time homebuyer?</div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { val: true, label: 'Yes (First-Time)' },
                      { val: false, label: 'No (Repeat)' },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => handleToggleFirstTime(opt.val)}
                        className={`py-2 px-3 rounded-xl border text-sm font-semibold transition-colors ${
                          isFirstTime === opt.val
                            ? 'bg-[#269789] text-white border-[#269789]'
                            : 'bg-[#FBF8F4] text-[#1B1633] border-[#CFC9DB] hover:border-[#3A2B6D]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Credit Score Tier */}
                <div>
                  <div className="text-sm font-semibold text-[#3E3757] mb-2">Credit score range</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {CREDIT_PILLS.map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => handleSelectCredit(tier.id)}
                        className={`py-2 px-2 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap ${
                          creditBand === tier.id
                            ? 'bg-[#CE4C6D] text-white border-[#CE4C6D]'
                            : 'bg-[#FBF8F4] text-[#1B1633] border-[#CFC9DB] hover:border-[#3A2B6D]'
                        }`}
                      >
                        {tier.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Apply DMV Assistance Toggle */}
                <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#EEBC8E]/22 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyAssistance}
                    onChange={(e) => setApplyAssistance(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-[#3A2B6D]"
                  />
                  <span className="text-sm text-[#1B1633] leading-snug">
                    <strong className="text-[#3A2B6D] block">
                      Include matched {selectedState} assistance in graph
                    </strong>
                    {assistanceScenario.programLabel}
                  </span>
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Interactive Graph & Summary */}
        <div className="lg:col-span-7 space-y-6">
          {/* Headline KPI Strip — Open warm champagne surface */}
          <div className="rounded-2xl bg-[#EEBC8E]/22 p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <div className="text-sm font-bold text-[#3A2B6D]">Estimated Monthly Payment</div>
              <div className="mt-1 font-mono text-3xl md:text-4xl font-bold text-[#1B1633] tabular-nums">
                {formatCurrency(finance.totalMonthly)}
                <span className="text-base font-sans font-medium text-[#3E3757]"> / mo</span>
              </div>
              <div
                className={`mt-1.5 text-sm font-bold ${
                  fitsBudget ? 'text-[#196F65]' : 'text-[#B03656]'
                }`}
              >
                {fitsBudget
                  ? `Fits your ${formatCurrency(answers.monthlyBudget)}/mo survey target`
                  : `${formatCurrency(budgetDiff)}/mo above your ${formatCurrency(answers.monthlyBudget)} target`}
              </div>
            </div>

            <div className="sm:border-l sm:border-[#D8B692] sm:pl-6">
              <div className="text-sm font-bold text-[#3A2B6D]">
                Est. Cash Needed at Closing ({selectedState})
              </div>
              <div className="mt-1 font-mono text-3xl md:text-4xl font-bold text-[#196F65] tabular-nums">
                {formatCurrency(finance.cashWithAssistance)}
              </div>
              <div className="mt-1.5 text-sm font-medium text-[#3E3757]">
                {finance.appliedCredit > 0 ? (
                  <>
                    Saves <strong className="text-[#B03656]">{formatCurrency(finance.appliedCredit)}</strong> upfront with assistance
                  </>
                ) : (
                  <>Includes {formatCurrency(finance.downDollars)} down + ~{formatCurrency(finance.estClosingCosts)} closing</>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Graph Card */}
          <div className="bg-[#FFFFFF] border border-[#CFC9DB] rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E0DAE8]">
              <h2 className="font-display text-xl font-bold text-[#3A2B6D]">
                Interactive Cost Graph
              </h2>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'monthly', label: 'Monthly Breakdown' },
                    { id: 'rate_curve', label: 'Rate Sensitivity' },
                    { id: 'cash_close', label: 'Assistance Savings' },
                  ] as { id: ChartTab; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setChartTab(tab.id)}
                    className={`px-3.5 py-2 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap ${
                      chartTab === tab.id
                        ? 'bg-[#3A2B6D] text-white border-[#3A2B6D]'
                        : 'bg-[#FBF8F4] text-[#1B1633] border-[#CFC9DB] hover:border-[#3A2B6D]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Chart Mode 1: Monthly Stacked Bar & Component Bars */}
            {chartTab === 'monthly' && (
              <div className="mt-6 space-y-6">
                {/* Full-width proportion bar */}
                <div>
                  <div className="flex items-center justify-between text-sm font-semibold text-[#3E3757] mb-2">
                    <span>Where every dollar goes each month</span>
                    <span className="font-mono text-[#1B1633] tabular-nums">
                      {formatCurrency(finance.totalMonthly)}/mo
                    </span>
                  </div>
                  <div className="h-9 w-full rounded-xl overflow-hidden flex bg-[#F3EFF8]">
                    {breakdownBars.map((seg) => {
                      const pct = (seg.amount / Math.max(1, finance.totalMonthly)) * 100;
                      return (
                        <div
                          key={seg.label}
                          style={{ width: `${pct}%`, backgroundColor: seg.color }}
                          title={`${seg.label}: ${formatCurrency(seg.amount)}/mo`}
                          className="h-full transition-all duration-300"
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Clean horizontal comparison bars */}
                <div className="space-y-3.5">
                  {breakdownBars.map((item) => {
                    const pct = Math.round((item.amount / Math.max(1, finance.totalMonthly)) * 100);
                    return (
                      <div key={item.label}>
                        <div className="flex items-center justify-between gap-2 text-sm mb-1">
                          <span className="inline-flex items-center gap-2 font-semibold text-[#1B1633]">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            {item.label}
                          </span>
                          <span className="font-mono font-bold text-[#1B1633] tabular-nums">
                            {formatCurrency(item.amount)} ({pct}%)
                          </span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-[#F3EFF8] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.max(3, pct)}%`, backgroundColor: item.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Chart Mode 2: Interactive Rate Sensitivity Curve */}
            {chartTab === 'rate_curve' && (
              <div className="mt-6">
                <p className="text-sm text-[#3E3757] mb-3">
                  See how a change in mortgage rate shifts your monthly payment. The teal dashed line marks your{' '}
                  <strong className="text-[#196F65]">{formatCurrency(answers.monthlyBudget)}/mo</strong> budget target.
                </p>
                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${svgW} ${svgH}`}
                    className="w-full h-auto min-w-[340px]"
                    role="img"
                    aria-label="Interactive monthly payment curve by mortgage rate"
                  >
                    {/* Horizontal grid lines */}
                    {[0, 0.33, 0.66, 1].map((t) => {
                      const val = minVal + valSpan * t;
                      const yPos = yForMonthly(val);
                      return (
                        <g key={t}>
                          <line
                            x1={padL}
                            y1={yPos}
                            x2={svgW - padR}
                            y2={yPos}
                            stroke="#E6E0EE"
                            strokeWidth="1"
                          />
                          <text
                            x={padL - 8}
                            y={yPos + 4}
                            textAnchor="end"
                            fill="#3E3757"
                            fontSize="11"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {formatCurrency(val)}
                          </text>
                        </g>
                      );
                    })}

                    {/* Target budget dashed line */}
                    <line
                      x1={padL}
                      y1={budgetLineY}
                      x2={svgW - padR}
                      y2={budgetLineY}
                      stroke="#269789"
                      strokeWidth="2"
                      strokeDasharray="6 4"
                    />
                    <text
                      x={svgW - padR}
                      y={budgetLineY - 6}
                      textAnchor="end"
                      fill="#196F65"
                      fontSize="11"
                      fontWeight="700"
                    >
                      Your Target ({formatCurrency(answers.monthlyBudget)})
                    </text>

                    {/* Payment curve */}
                    <polyline
                      fill="none"
                      stroke="#3A2B6D"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylinePoints}
                    />

                    {/* Rate points */}
                    {rateCurvePoints.map((pt) => (
                      <g key={pt.rate}>
                        <circle
                          cx={xForRate(pt.rate)}
                          cy={yForMonthly(pt.monthly)}
                          r="4"
                          fill="#FFFFFF"
                          stroke="#31A0B3"
                          strokeWidth="2"
                        />
                        <text
                          x={xForRate(pt.rate)}
                          y={svgH - 10}
                          textAnchor="middle"
                          fill="#3E3757"
                          fontSize="11"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {pt.rate.toFixed(1)}%
                        </text>
                      </g>
                    ))}

                    {/* Active Rate Marker */}
                    <circle
                      cx={activeDotX}
                      cy={activeDotY}
                      r="11"
                      fill="#EEBC8E"
                      fillOpacity="0.6"
                    />
                    <circle
                      cx={activeDotX}
                      cy={activeDotY}
                      r="6"
                      fill="#CE4C6D"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      x={Math.min(svgW - 88, Math.max(padL + 10, activeDotX))}
                      y={Math.max(18, activeDotY - 14)}
                      textAnchor="middle"
                      fill="#B03656"
                      fontSize="12"
                      fontWeight="700"
                    >
                      {interestRate.toFixed(2)}%: {formatCurrency(finance.totalMonthly)}
                    </text>
                  </svg>
                </div>
              </div>
            )}

            {/* Chart Mode 3: Cash Needed at Closing With vs. Without Assistance */}
            {chartTab === 'cash_close' && (
              <div className="mt-6 space-y-5">
                <p className="text-sm text-[#3E3757]">
                  Comparing estimated upfront cash (down payment + closing costs) in{' '}
                  <strong className="text-[#3A2B6D]">{STATE_TAX_RATES[selectedState].label}</strong>{' '}
                  before and after applying your matched assistance program.
                </p>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm font-bold text-[#1B1633] mb-1.5">
                      <span>Without DMV Assistance</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(finance.cashWithoutAssistance)}
                      </span>
                    </div>
                    <div className="h-8 rounded-xl bg-[#F3EFF8] overflow-hidden">
                      <div
                        className="h-full rounded-xl bg-[#3A2B6D] transition-all duration-300"
                        style={{ width: '100%' }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm font-bold text-[#196F65] mb-1.5">
                      <span>With {assistanceScenario.programLabel}</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(finance.cashWithAssistance)}
                      </span>
                    </div>
                    <div className="h-8 rounded-xl bg-[#F3EFF8] overflow-hidden">
                      <div
                        className="h-full rounded-xl bg-[#269789] transition-all duration-300"
                        style={{
                          width: `${Math.max(
                            10,
                            Math.round(
                              (finance.cashWithAssistance /
                                Math.max(1, finance.cashWithoutAssistance)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <p className="text-sm text-[#3E3757] pt-3 border-t border-[#E0DAE8]">
                  <strong className="text-[#3A2B6D]">How it works:</strong> {assistanceScenario.note}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Matched DMV & HUD Assistance Programs (moved here from SearchKitView) */}
      <div className="mt-14 pt-10 border-t border-[#CFC9DB]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#3A2B6D]">
              Your {STATE_TAX_RATES[selectedState].label} &amp; HUD Assistance Plan
            </h2>
            <p className="text-base text-[#3E3757] mt-1">
              Updates automatically as you toggle your state, first-time buyer status, and credit range above.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToNeighborhoodQuiz}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#CE4C6D] text-white text-sm font-bold hover:bg-[#B03656] transition-colors whitespace-nowrap"
          >
            Take the DMV Neighborhood Quiz
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-8 divide-y divide-[#CFC9DB]">
          {matchedPrograms.map((prog) => (
            <div key={prog.id} className="py-6 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-[#3A2B6D]">{prog.name}</h3>
                <span className="text-sm font-bold text-[#196F65]">
                  {prog.jurisdiction} · {prog.eligibilityStatus}
                </span>
              </div>
              <p className="text-base font-bold text-[#B03656] mt-1">{prog.benefitHeadline}</p>
              <p className="text-base text-[#3E3757] mt-1.5">{prog.plainSummary}</p>
              <ul className="mt-3 space-y-1 text-sm font-medium text-[#1B1633]">
                {prog.requirements.map((req) => (
                  <li key={req}>• {req}</li>
                ))}
              </ul>
              <a
                href={prog.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 mt-3 text-sm font-bold text-[#217D8E] underline underline-offset-4 hover:text-[#3A2B6D]"
              >
                Visit {prog.officialLabel}
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
