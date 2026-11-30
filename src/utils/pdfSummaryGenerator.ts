import { jsPDF } from 'jspdf';
import {
  AssistanceProgram,
  BuyerPersonaProfile,
  HomebuyingReadinessAssessment,
  HomeCandidate,
  NeighborhoodMatchProfile,
  StructuredHomebuyerSummary,
  SurveyAnswers,
} from '../types/homebuying';
import { formatCurrency, PortalSearchLinks } from './homebuyingEngine';

interface PdfSummaryPayload {
  answers: SurveyAnswers;
  buyerProfile: BuyerPersonaProfile;
  structuredSummary: StructuredHomebuyerSummary;
  readiness: HomebuyingReadinessAssessment;
  portalLinks: PortalSearchLinks;
  matchedPrograms: AssistanceProgram[];
  likedHomes: HomeCandidate[];
  activeFilters: {
    areaLabel: string;
    maxPrice: number;
    minBeds: number;
    maxHoa: number | null;
    homeTypes: string[];
    activeKeywords: string[];
  };
}

// Luxury Winter RGB palette
const COLORS = {
  indigo: [58, 43, 109] as [number, number, number], // #3A2B6D
  berry: [206, 76, 109] as [number, number, number], // #CE4C6D
  berryDark: [176, 54, 86] as [number, number, number], // #B03656
  jade: [25, 111, 101] as [number, number, number], // #196F65
  cerulean: [33, 125, 142] as [number, number, number], // #217D8E
  champagneBg: [251, 243, 234] as [number, number, number],
  ink: [27, 22, 51] as [number, number, number], // #1B1633
  muted: [62, 55, 87] as [number, number, number], // #3E3757
  hairline: [207, 201, 219] as [number, number, number], // #CFC9DB
  surface: [251, 248, 244] as [number, number, number], // #FBF8F4
  white: [255, 255, 255] as [number, number, number],
};

function cleanPdfText(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, ' - ')
    .replace(/\u00B7/g, '|')
    .replace(/\u2022/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7E\n]/g, '');
}

export function downloadBuyerSummaryPdf(payload: PdfSummaryPayload): void {
  const { buyerProfile, structuredSummary, readiness, portalLinks, matchedPrograms, activeFilters } =
    payload;
  const { financialSummary, homeCharacteristics, topNeighborhoods, moreNeighborhoods } =
    structuredSummary;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const contentWidth = pageWidth - marginX * 2;
  const bottomMargin = 54;
  let y = 0;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - bottomMargin) {
      doc.addPage();
      y = 52;
    }
  };

  const drawSectionHeading = (title: string, subtitle?: string) => {
    ensureSpace(subtitle ? 46 : 32);
    doc.setDrawColor(...COLORS.hairline);
    doc.setLineWidth(0.75);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 20;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...COLORS.indigo);
    doc.text(cleanPdfText(title), marginX, y);
    y += 15;

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...COLORS.muted);
      const lines = doc.splitTextToSize(cleanPdfText(subtitle), contentWidth);
      doc.text(lines, marginX, y);
      y += lines.length * 13 + 8;
    } else {
      y += 4;
    }
  };

  const drawNeighborhoodBlock = (nbhd: NeighborhoodMatchProfile, rank?: number) => {
    const traits: Array<[string, string]> = [
      ['School ratings', nbhd.schoolRatings],
      ['Close to hospital', nbhd.closeToHospital],
      ['Number of playgrounds', nbhd.numberOfPlaygrounds],
      ['Metro access', nbhd.metroAccess],
      ['Safety ratings', nbhd.safetyRatings],
    ];

    const wrappedHook = doc.splitTextToSize(cleanPdfText(nbhd.whyItMatches), contentWidth - 24);
    const wrappedTraits = traits.map(([k, v]) => ({
      label: `${k}:`,
      lines: doc.splitTextToSize(cleanPdfText(v), contentWidth - 155),
    }));
    const traitHeight = wrappedTraits.reduce(
      (sum, t) => sum + Math.max(1, t.lines.length) * 12 + 4,
      0
    );
    const boxHeight = 46 + wrappedHook.length * 12.5 + 10 + traitHeight + 12;

    ensureSpace(boxHeight + 10);

    doc.setFillColor(...COLORS.surface);
    doc.setDrawColor(...COLORS.hairline);
    doc.setLineWidth(0.75);
    doc.roundedRect(marginX, y, contentWidth, boxHeight, 7, 7, 'FD');

    if (rank !== undefined) {
      doc.setFillColor(...COLORS.berry);
      doc.rect(marginX, y + 8, 4, boxHeight - 16, 'F');
    }

    let ny = y + 20;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(...COLORS.indigo);
    const heading =
      rank !== undefined
        ? `#${rank}  ${nbhd.name} (${nbhd.cityState})`
        : `${nbhd.name} (${nbhd.cityState})`;
    doc.text(cleanPdfText(heading), marginX + 14, ny);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.jade);
    doc.text(
      cleanPdfText(`${nbhd.matchScore}% Match | ${nbhd.financeFitLabel}`),
      pageWidth - marginX - 14,
      ny,
      { align: 'right' }
    );

    ny += 14;
    doc.setFont('courier', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.berryDark);
    doc.text(cleanPdfText(`Typical range: ${nbhd.priceRangeLabel}`), marginX + 14, ny);

    ny += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.ink);
    doc.text(wrappedHook, marginX + 14, ny);
    ny += wrappedHook.length * 12.5 + 8;

    wrappedTraits.forEach((t) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...COLORS.indigo);
      doc.text(t.label, marginX + 14, ny);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...COLORS.ink);
      doc.text(t.lines, marginX + 135, ny);
      ny += Math.max(1, t.lines.length) * 12 + 4;
    });

    y += boxHeight + 10;
  };

  // --- HEADER BANNER ---
  doc.setFillColor(...COLORS.indigo);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setFillColor(...COLORS.berry);
  doc.rect(0, 88, pageWidth, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(238, 188, 142);
  doc.text('YOUR HOME BUYING ADVENTURE  |  PERSONALIZED HOMEBUYER PROFILE', marginX, 29);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(...COLORS.white);
  doc.text(cleanPdfText(buyerProfile.archetypeTitle), marginX, 54);

  const generatedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(225, 220, 238);
  doc.text(
    cleanPdfText(`"${buyerProfile.tagline}"  |  Prepared ${generatedDate}`),
    marginX,
    74,
    { maxWidth: contentWidth }
  );

  y = 110;

  // --- SECTION 1: FINANCIAL SUMMARY ---
  drawSectionHeading(
    'Financial Summary',
    `Readiness score: ${readiness.score}/100 (${readiness.overallTier}) | ${financialSummary.targetPriceLabel}`
  );

  // Two highlight boxes: Total Cost Feasible + Expected Monthly Mortgage (Range)
  const colGap = 14;
  const colW = (contentWidth - colGap) / 2;
  const downNoteLines = doc.splitTextToSize(cleanPdfText(financialSummary.downPaymentNote), colW - 20);
  const monthNoteLines = doc.splitTextToSize(
    cleanPdfText(financialSummary.monthlyRangeNote),
    colW - 20
  );
  const metricBoxH = 44 + Math.max(downNoteLines.length, monthNoteLines.length) * 12 + 12;

  ensureSpace(metricBoxH + 14);
  // Left Box: Total Cost Feasible
  doc.setFillColor(...COLORS.champagneBg);
  doc.roundedRect(marginX, y, colW, metricBoxH, 7, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.indigo);
  doc.text('TOTAL COST FEASIBLE', marginX + 10, y + 18);
  doc.setFont('courier', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...COLORS.ink);
  doc.text(cleanPdfText(financialSummary.totalCostFeasible), marginX + 10, y + 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(...COLORS.muted);
  doc.text(downNoteLines, marginX + 10, y + 51);

  // Right Box: Expected Monthly Mortgage (Range)
  const rightX = marginX + colW + colGap;
  doc.setFillColor(...COLORS.champagneBg);
  doc.roundedRect(rightX, y, colW, metricBoxH, 7, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.indigo);
  doc.text('EXPECTED MONTHLY MORTGAGE (RANGE)', rightX + 10, y + 18);
  doc.setFont('courier', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...COLORS.jade);
  doc.text(cleanPdfText(financialSummary.expectedMonthlyRange), rightX + 10, y + 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(...COLORS.muted);
  doc.text(monthNoteLines, rightX + 10, y + 51);

  y += metricBoxH + 16;

  // Other Relevant Fees & Taxes
  ensureSpace(34);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...COLORS.indigo);
  doc.text('Other Fees and Taxes That Are Relevant', marginX, y);
  y += 14;

  financialSummary.otherFeesAndTaxes.forEach((fee) => {
    const lines = doc.splitTextToSize(cleanPdfText(fee.detail), contentWidth - 14);
    ensureSpace(lines.length * 12.5 + 18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.berryDark);
    doc.text(`- ${cleanPdfText(fee.label)}`, marginX, y);
    y += 12.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(...COLORS.ink);
    doc.text(lines, marginX + 10, y);
    y += lines.length * 12.5 + 6;
  });

  y += 4;

  // --- SECTION 2: HOME CHARACTERISTICS ---
  drawSectionHeading('Home Characteristics');

  // General Description
  const descLines = doc.splitTextToSize(
    cleanPdfText(homeCharacteristics.generalDescription),
    contentWidth
  );
  ensureSpace(descLines.length * 13 + 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.jade);
  doc.text('General Description', marginX, y);
  y += 13;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.ink);
  doc.text(descLines, marginX, y);
  y += descLines.length * 13 + 12;

  // Key Features Desired
  ensureSpace(34);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.indigo);
  doc.text('Key Features Desired', marginX, y);
  y += 14;

  homeCharacteristics.keyFeaturesDesired.forEach((feat) => {
    const lines = doc.splitTextToSize(cleanPdfText(feat), contentWidth - 16);
    ensureSpace(lines.length * 12.5 + 4);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.jade);
    doc.text('-', marginX + 2, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...COLORS.ink);
    doc.text(lines, marginX + 12, y);
    y += lines.length * 12.5 + 4;
  });

  y += 8;

  // Things to Watch Out For
  ensureSpace(34);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.berryDark);
  doc.text('Things to Watch Out For', marginX, y);
  y += 14;

  homeCharacteristics.thingsToWatchOutFor.forEach((warn) => {
    const lines = doc.splitTextToSize(cleanPdfText(warn), contentWidth - 16);
    ensureSpace(lines.length * 12.5 + 6);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.berry);
    doc.text('!', marginX + 2, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...COLORS.ink);
    doc.text(lines, marginX + 12, y);
    y += lines.length * 12.5 + 5;
  });

  y += 6;

  // --- SECTION 3: NEIGHBORHOOD BREAKDOWN ---
  drawSectionHeading(
    'Neighborhood Breakdown — Top 3 Profile Matches',
    'Ranked using your financial range, location requirements, and desired home characteristics.'
  );

  topNeighborhoods.forEach((nbhd, idx) => {
    drawNeighborhoodBlock(nbhd, idx + 1);
  });

  if (moreNeighborhoods.length > 0) {
    drawSectionHeading(
      'More DMV Neighborhoods Based on Your Finances',
      `Additional areas sorted by closeness to your ${financialSummary.totalCostFeasible} feasible price range.`
    );
    moreNeighborhoods.slice(0, 4).forEach((nbhd) => {
      drawNeighborhoodBlock(nbhd);
    });
  }

  // --- SECTION 4: SEARCH KIT & MATCHED ASSISTANCE SUMMARY ---
  drawSectionHeading(
    'Your Zillow & Redfin Search Kit & Assistance Programs',
    'Quick-launch search filters and DMV/HUD programs matched to your profile.'
  );

  const filterLines = [
    `Primary Search Area: ${activeFilters.areaLabel}`,
    `Max Price: ${formatCurrency(activeFilters.maxPrice)}  |  Min Bedrooms: ${activeFilters.minBeds}+  |  Max HOA: ${activeFilters.maxHoa !== null ? `${formatCurrency(activeFilters.maxHoa)}/mo` : 'Any'}`,
    `Home Types: ${activeFilters.homeTypes.length > 0 ? activeFilters.homeTypes.join(', ') : 'Any'}`,
    `Keywords: ${activeFilters.activeKeywords.length > 0 ? activeFilters.activeKeywords.join(', ') : 'None selected'}`,
  ];
  const wrappedFilters = filterLines.flatMap((l) =>
    doc.splitTextToSize(cleanPdfText(l), contentWidth - 24)
  );
  const filterH = wrappedFilters.length * 13 + 42;
  ensureSpace(filterH + 12);

  doc.setFillColor(...COLORS.champagneBg);
  doc.roundedRect(marginX, y, contentWidth, filterH, 7, 7, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(...COLORS.ink);
  doc.text(wrappedFilters, marginX + 12, y + 18);

  const linkY = y + wrappedFilters.length * 13 + 28;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.berryDark);
  doc.textWithLink('Open Pre-Filtered Zillow Search ->', marginX + 12, linkY, {
    url: portalLinks.zillowUrl,
  });
  doc.setTextColor(...COLORS.cerulean);
  doc.textWithLink('Open Pre-Filtered Redfin Search ->', marginX + 225, linkY, {
    url: portalLinks.redfinUrl,
  });
  y += filterH + 14;

  matchedPrograms.slice(0, 4).forEach((prog) => {
    const line = `${prog.name} (${prog.jurisdiction} - ${prog.eligibilityStatus}): ${prog.benefitHeadline}`;
    const wrapped = doc.splitTextToSize(cleanPdfText(line), contentWidth - 10);
    ensureSpace(wrapped.length * 12.5 + 8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(...COLORS.indigo);
    doc.text(wrapped, marginX, y);
    y += wrapped.length * 12.5 + 5;
  });

  // --- PAGE FOOTERS ---
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...COLORS.hairline);
    doc.setLineWidth(0.5);
    doc.line(marginX, pageHeight - 36, pageWidth - marginX, pageHeight - 36);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.muted);
    doc.text(
      'Your Home Buying Adventure | Educational estimates only; verify loan terms, schools, and local data independently.',
      marginX,
      pageHeight - 22
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 22, {
      align: 'right',
    });
  }

  const slug = buyerProfile.archetypeTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`your-home-buying-adventure-${slug || 'homebuyer-summary'}.pdf`);
}
