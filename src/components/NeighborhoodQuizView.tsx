import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink, RotateCcw, Sparkles } from 'lucide-react';
import dmvRowhouseStoopImg from '../assets/images/dmv_rowhouse_stoop_1795644482833.jpg';
import { DMVAreaId, PlateStyleId } from '../types/homebuying';
import { ArchitecturalPlate } from './ArchitecturalPlate';
import { QuizSceneArt, QuizSceneId } from './QuizSceneArt';

interface NeighborhoodQuizViewProps {
  onApplyAreaAndSearch: (areaId: DMVAreaId) => void;
}

type NeighborhoodId =
  | 'petworth_capitol_hill'
  | 'dupont_logan'
  | 'takoma_silver_spring'
  | 'del_ray_old_town'
  | 'ballston_navy_yard'
  | 'hyattsville_arts'
  | 'reston_lake_anne'
  | 'bowie_suburban_md';

interface QuizChoice {
  id: string;
  label: string;
  vibeHint: string;
  scene: QuizSceneId;
  scores: Partial<Record<NeighborhoodId, number>>;
}

interface QuizQuestion {
  id: string;
  prompt: string;
  subtitle: string;
  choices: QuizChoice[];
}

interface NeighborhoodResult {
  id: NeighborhoodId;
  neighborhoodName: string;
  areaId: DMVAreaId;
  personalityTitle: string;
  tagline: string;
  description: string;
  vibeTraits: string[];
  localSpots: string;
  typicalHomes: string;
  plateId: PlateStyleId;
  scene: QuizSceneId;
  zillowUrl: string;
  redfinUrl: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'saturday',
    prompt: "It's Saturday at 10:15 AM. Where are we finding you?",
    subtitle: 'Pick the morning picture that feels most like your real life.',
    choices: [
      {
        id: 'stoop_coffee',
        label: 'Oat latte on a brick stoop before hitting Eastern Market or a bakery',
        vibeHint: 'Porch chats, rowhouses, and neighborhood buzz',
        scene: 'stoop_coffee',
        scores: { petworth_capitol_hill: 3, del_ray_old_town: 2, dupont_logan: 1 },
      },
      {
        id: 'farmers_tote',
        label: 'Leafy farmers market run with a canvas tote and fresh sourdough',
        vibeHint: 'Tree canopy, indie shops, and warm community',
        scene: 'farmers_market',
        scores: { takoma_silver_spring: 3, del_ray_old_town: 2, hyattsville_arts: 2 },
      },
      {
        id: 'metro_gym',
        label: 'Boutique fitness class, iced matcha, and strolling past sleek plazas',
        vibeHint: 'High-energy, modern, and steps to Metro',
        scene: 'metro_rooftop',
        scores: { ballston_navy_yard: 3, dupont_logan: 2 },
      },
      {
        id: 'sunny_deck',
        label: 'Hosting friends on a sunny back deck with playlists and zero parking stress',
        vibeHint: 'Spacious yard, trails, and peaceful breathing room',
        scene: 'sunny_deck',
        scores: { bowie_suburban_md: 3, reston_lake_anne: 3, hyattsville_arts: 1 },
      },
    ],
  },
  {
    id: 'transit',
    prompt: 'What is your ideal DMV transit relationship?',
    subtitle: 'Be honest about how much you actually want to drive on I-495.',
    choices: [
      {
        id: 'car_free',
        label: '"What is a car? Give me two Metro lines and a bike lane."',
        vibeHint: 'Walk Score 90+ and effortless city errands',
        scene: 'bike_metro',
        scores: { dupont_logan: 3, ballston_navy_yard: 2, petworth_capitol_hill: 2 },
      },
      {
        id: 'main_street_spot',
        label: 'Walkable main street during the week, plus an easy parking spot for road trips',
        vibeHint: 'Best-of-both-worlds neighborhood living',
        scene: 'main_street_car',
        scores: { del_ray_old_town: 3, takoma_silver_spring: 2, petworth_capitol_hill: 2 },
      },
      {
        id: 'metro_plus_garage',
        label: 'Close to Metro or commuter rail AND a driveway or garage',
        vibeHint: 'Smart value with easy access to DC',
        scene: 'metro_rooftop',
        scores: { hyattsville_arts: 3, reston_lake_anne: 2, takoma_silver_spring: 2 },
      },
      {
        id: 'real_driveway',
        label: 'A real driveway, mature trees, and quick access to trails and highways',
        vibeHint: 'Spread out without circling the block',
        scene: 'craftsman_porch',
        scores: { bowie_suburban_md: 3, reston_lake_anne: 3 },
      },
    ],
  },
  {
    id: 'front_door',
    prompt: 'Pick your dream DMV front door aesthetic:',
    subtitle: 'Which entrance makes you smile every time you pull out your keys?',
    choices: [
      {
        id: 'painted_brick',
        label: 'Bright berry or teal door on a 1920s brick rowhouse with a front porch',
        vibeHint: 'Classic Washington charm with story and soul',
        scene: 'stoop_coffee',
        scores: { petworth_capitol_hill: 3, del_ray_old_town: 3 },
      },
      {
        id: 'craftsman_porch',
        label: 'Warm Craftsman porch tucked under towering oak and maple trees',
        vibeHint: 'Cozy woodwork, porch swings, and garden beds',
        scene: 'craftsman_porch',
        scores: { takoma_silver_spring: 3, hyattsville_arts: 3 },
      },
      {
        id: 'glass_rooftop',
        label: 'Sleek floor-to-ceiling windows, elevator convenience, and rooftop views',
        vibeHint: 'Bright, crisp, and zero exterior chores',
        scene: 'balcony_plant',
        scores: { ballston_navy_yard: 3, dupont_logan: 2 },
      },
      {
        id: 'classic_yard',
        label: 'Brick colonial or mid-century rambler opening onto a fenced green yard',
        vibeHint: 'Timeless space with room to grow',
        scene: 'herb_garden',
        scores: { bowie_suburban_md: 3, reston_lake_anne: 2 },
      },
    ],
  },
  {
    id: 'weekend',
    prompt: 'Choose your signature DMV weekend ritual:',
    subtitle: 'No wrong answers—just pure local joy.',
    choices: [
      {
        id: 'museums_wine',
        label: 'Free Smithsonian hop, indie cinema, and a cozy neighborhood wine bar',
        vibeHint: 'Culture-rich and effortlessly urban',
        scene: 'museum_wine',
        scores: { dupont_logan: 3, petworth_capitol_hill: 2 },
      },
      {
        id: 'indie_mainstreet',
        label: 'Indie bookstore browsing, dog-friendly patios, and local ice cream',
        vibeHint: 'Small-town warmth right beside the capital',
        scene: 'indie_bookstore',
        scores: { del_ray_old_town: 3, takoma_silver_spring: 3 },
      },
      {
        id: 'waterfront_trivia',
        label: 'Potomac trail run, waterfront tacos, and trivia night with friends',
        vibeHint: 'Active, social, and always something new',
        scene: 'waterfront_trail',
        scores: { ballston_navy_yard: 3, del_ray_old_town: 1 },
      },
      {
        id: 'breweries_trails',
        label: 'Wooded lake walk, local craft brewery, and backyard grilling at sunset',
        vibeHint: 'Laid-back, leafy, and restorative',
        scene: 'lake_brewery',
        scores: { reston_lake_anne: 3, hyattsville_arts: 2, bowie_suburban_md: 2 },
      },
    ],
  },
  {
    id: 'yard_projects',
    prompt: 'How do you truly feel about yard work & weekend projects?',
    subtitle: 'Think about a sunny Sunday afternoon in May.',
    choices: [
      {
        id: 'zero_lawn',
        label: '"Hard pass on lawnmowers—give me a balcony or building roof deck."',
        vibeHint: 'Lock-and-leave convenience',
        scene: 'balcony_plant',
        scores: { dupont_logan: 3, ballston_navy_yard: 3 },
      },
      {
        id: 'porch_planters',
        label: 'Front-porch herbs, twinkle lights, and a compact courtyard patio',
        vibeHint: 'Charming outdoor nook without a 3-hour chore list',
        scene: 'stoop_coffee',
        scores: { del_ray_old_town: 3, petworth_capitol_hill: 2, hyattsville_arts: 2 },
      },
      {
        id: 'wooded_paths',
        label: 'Surrounding nature trails and lake paths managed by the community',
        vibeHint: 'All the greenery with way less raking',
        scene: 'lake_brewery',
        scores: { reston_lake_anne: 3, takoma_silver_spring: 2 },
      },
      {
        id: 'full_garden',
        label: 'Bring on the raised veggie beds, fire pit, and room for pets to sprint!',
        vibeHint: 'A real backyard oasis of your own',
        scene: 'herb_garden',
        scores: { bowie_suburban_md: 3, takoma_silver_spring: 2, hyattsville_arts: 2 },
      },
    ],
  },
  {
    id: 'food_stop',
    prompt: 'Pick your go-to DMV comfort food mission:',
    subtitle: 'Your neighborhood dining personality says everything.',
    choices: [
      {
        id: 'bakery_bistro',
        label: 'Flaky croissants, sidewalk bistros, and lively neighborhood coffee roasters',
        vibeHint: 'Classic DC café culture',
        scene: 'bakery_croissant',
        scores: { dupont_logan: 3, petworth_capitol_hill: 2, del_ray_old_town: 2 },
      },
      {
        id: 'global_eats',
        label: 'Unbeatable pupusas, Ethiopian platters, pho, and creative local breweries',
        vibeHint: 'Vibrant, diverse, and flavor-packed corridors',
        scene: 'global_eats',
        scores: { hyattsville_arts: 3, takoma_silver_spring: 3, petworth_capitol_hill: 2 },
      },
      {
        id: 'food_hall',
        label: 'Trendy food halls, rooftop cocktails, and newly opened tasting spots',
        vibeHint: 'Buzzing dining scene steps from home',
        scene: 'food_hall',
        scores: { ballston_navy_yard: 3, dupont_logan: 2 },
      },
      {
        id: 'lakeside_pizza',
        label: 'Lakeside farmers market peaches, wood-fired pizza, and cozy neighborhood diners',
        vibeHint: 'Relaxed local favorites with easy parking',
        scene: 'lakeside_pizza',
        scores: { reston_lake_anne: 3, bowie_suburban_md: 3 },
      },
    ],
  },
  {
    id: 'dealbreaker',
    prompt: 'Last one! What is your secret DMV homebuying dealbreaker?',
    subtitle: 'The one thing you refuse to compromise on.',
    choices: [
      {
        id: 'no_traffic_errands',
        label: 'Having to get in a car just to grab coffee or meet a friend',
        vibeHint: 'Walkability first, always',
        scene: 'bike_metro',
        scores: { dupont_logan: 3, ballston_navy_yard: 2, del_ray_old_town: 2 },
      },
      {
        id: 'no_cookie_cutter',
        label: 'Cookie-cutter streets with zero architectural character or soul',
        vibeHint: 'History, porches, and creative neighborhoods',
        scene: 'indie_bookstore',
        scores: { petworth_capitol_hill: 3, takoma_silver_spring: 3, hyattsville_arts: 2 },
      },
      {
        id: 'no_high_hoa',
        label: 'Steep monthly condo fees eating into my travel and dining fund',
        vibeHint: 'Smart monthly equity and breathing room',
        scene: 'craftsman_porch',
        scores: { hyattsville_arts: 3, bowie_suburban_md: 3, petworth_capitol_hill: 2 },
      },
      {
        id: 'no_cramped_space',
        label: 'Cramped closets, noisy walls, and nowhere for guests or hobbies',
        vibeHint: 'Calm, spacious, and tucked near nature',
        scene: 'sunny_deck',
        scores: { bowie_suburban_md: 3, reston_lake_anne: 3 },
      },
    ],
  },
];

const NEIGHBORHOOD_RESULTS: Record<NeighborhoodId, NeighborhoodResult> = {
  petworth_capitol_hill: {
    id: 'petworth_capitol_hill',
    neighborhoodName: 'Petworth & Capitol Hill, DC',
    areaId: 'dc',
    personalityTitle: 'The Porch-Front Storyteller',
    tagline: 'Warm red brick, lively stoops, and a neighborhood where everyone knows your dog’s name.',
    description:
      'You crave real DC character—think classic porch-front rowhouses, sunny bay windows, Saturday farmers markets, and tree-lined blocks where you can walk to dinner and still come home to your own front steps.',
    vibeTraits: ['Classic brick rowhouses', 'Walkable local markets', 'Zero-HOA equity focus'],
    localSpots: 'Upshur Street cafés, Eastern Market, neighborhood bookshops & porch hangs',
    typicalHomes: '1920s brick porch-front rowhouses with hardwood floors & finished basements',
    plateId: 'petworth_rowhouse',
    scene: 'stoop_coffee',
    zillowUrl: 'https://www.zillow.com/petworth-washington-dc/',
    redfinUrl: 'https://www.redfin.com/neighborhood/2080/DC/Washington/Petworth',
  },
  dupont_logan: {
    id: 'dupont_logan',
    neighborhoodName: 'Dupont Circle & Logan Circle, DC',
    areaId: 'dc',
    personalityTitle: 'The Sunlit City Flâneur',
    tagline: 'Sidewalk espressos, historic charm, and zero time wasted looking for parking.',
    description:
      'You thrive right in the heartbeat of DC. You love strolling beneath grand trees to museums, galleries, and cafés, then coming home to high ceilings, tall windows, and effortless lock-and-leave living.',
    vibeTraits: ['Car-free Walk Score 95+', 'Historic co-ops & boutique condos', 'Culture right outside'],
    localSpots: 'Dupont Sunday Farmers Market, 14th Street bistros, embassy-row walks',
    typicalHomes: 'Pre-war sunlit co-ops and boutique Victorian-era condominiums',
    plateId: 'dupont_coop',
    scene: 'museum_wine',
    zillowUrl: 'https://www.zillow.com/dupont-circle-washington-dc/',
    redfinUrl: 'https://www.redfin.com/neighborhood/763/DC/Washington/Dupont-Circle',
  },
  takoma_silver_spring: {
    id: 'takoma_silver_spring',
    neighborhoodName: 'Takoma Park & Silver Spring, MD',
    areaId: 'montgomery_md',
    personalityTitle: 'The Leafy Indie Creative',
    tagline: 'Big shade trees, porch swings, co-op groceries, and effortless Red Line charm.',
    description:
      'You want an eclectic, welcoming neighborhood with genuine heart. Takoma Park and close-in Silver Spring match your love for craftsman architecture, indie bakeries, global food, and lush green streets just outside DC.',
    vibeTraits: ['Craftsman & mid-century charm', 'Strong community arts vibe', 'Red Line Metro access'],
    localSpots: 'Takoma Farmers Market, Carroll Avenue indie shops, Sligo Creek Trail',
    typicalHomes: 'Porch-front Craftsman bungalows, brick ramblers & charming leafy cottages',
    plateId: 'takoma_craftsman',
    scene: 'craftsman_porch',
    zillowUrl: 'https://www.zillow.com/takoma-park-md/',
    redfinUrl: 'https://www.redfin.com/city/18952/MD/Takoma-Park',
  },
  del_ray_old_town: {
    id: 'del_ray_old_town',
    neighborhoodName: 'Del Ray & Old Town Alexandria, VA',
    areaId: 'arlington_alexandria_va',
    personalityTitle: 'The Main-Street Regular',
    tagline: 'Colorful front doors, dog-friendly patios, and storybook strolls down Mount Vernon Ave.',
    description:
      'You love a neighborhood that feels like a cheerful movie set—independent coffee roasters, neighborhood ice cream walks, charming brick townhomes, and super easy access to both the Potomac waterfront and DC.',
    vibeTraits: ['Walkable main-street warmth', 'Historic Virginia character', 'Quick hop to Metro & Potomac'],
    localSpots: 'Mount Vernon Avenue patios, Old Town waterfront, King Street boutiques',
    typicalHomes: 'Painted brick end-unit townhomes and storybook Del Ray cottages',
    plateId: 'del_ray_townhome',
    scene: 'main_street_car',
    zillowUrl: 'https://www.zillow.com/del-ray-alexandria-va/',
    redfinUrl: 'https://www.redfin.com/neighborhood/703/VA/Alexandria/Del-Ray',
  },
  ballston_navy_yard: {
    id: 'ballston_navy_yard',
    neighborhoodName: 'Ballston & Navy Yard Corridor',
    areaId: 'arlington_alexandria_va',
    personalityTitle: 'The Modern Metro Trailblazer',
    tagline: 'Move-in ready style, rooftop sunsets, and your favorite spots two blocks away.',
    description:
      'You want crisp, turn-key living with zero weekend repair headaches. Whether on the Orange/Silver Line in Ballston or along the Anacostia in Navy Yard, you love modern finishes, lively food halls, and fast commutes.',
    vibeTraits: ['Turn-key modern interiors', 'Steps to Metro & fitness', 'Lively dining & rooftops'],
    localSpots: 'Ballston Quarter, Yards Park waterfront, Potomac trail runs & rooftop lounges',
    typicalHomes: 'Modern sunlit condos and contemporary urban loft residences',
    plateId: 'ballston_condo',
    scene: 'metro_rooftop',
    zillowUrl: 'https://www.zillow.com/ballston-arlington-va/',
    redfinUrl: 'https://www.redfin.com/neighborhood/171/VA/Arlington/Ballston',
  },
  hyattsville_arts: {
    id: 'hyattsville_arts',
    neighborhoodName: 'Hyattsville & Gateway Arts District, MD',
    areaId: 'pg_md',
    personalityTitle: 'The Artsy Value Visionary',
    tagline: 'Creative neighborhood energy, brick charm, and way more square footage for your budget.',
    description:
      'You have an eye for neighborhoods with momentum, personality, and smart value. Hyattsville pairs indie breweries, vintage bungalows, and spacious modern townhomes with quick Green Line and DC access.',
    vibeTraits: ['Arts District creativity', 'Smart DMV price-to-space value', 'MD MMP assistance friendly'],
    localSpots: 'Route 1 breweries & coffee roasters, Vigilante Coffee, Anacostia Tributary Trails',
    typicalHomes: 'Bright multi-level brick townhomes and charming historic Arts District homes',
    plateId: 'hyattsville_townhome',
    scene: 'farmers_market',
    zillowUrl: 'https://www.zillow.com/hyattsville-md/',
    redfinUrl: 'https://www.redfin.com/city/8916/MD/Hyattsville',
  },
  reston_lake_anne: {
    id: 'reston_lake_anne',
    neighborhoodName: 'Reston & Lake Anne, VA',
    areaId: 'fairfax_reston_va',
    personalityTitle: 'The Wooded Trail Explorer',
    tagline: '55 miles of leafy pathways, lakeside Saturdays, and Silver Line access when you want the city.',
    description:
      'You recharge around trees, water, and calm trails—without giving up great restaurants or Metro access. Reston gives you lush greenery right outside your patio plus easy access to Dulles, Tysons, and DC.',
    vibeTraits: ['55+ miles of wooded trails', 'Lakeside farmers markets', 'Silver Line Metro access'],
    localSpots: 'Lake Anne Plaza, Reston Town Center, W&OD Bike Trail',
    typicalHomes: 'Wooded garden-style condos, contemporary townhomes & leafy cluster homes',
    plateId: 'reston_garden',
    scene: 'lake_brewery',
    zillowUrl: 'https://www.zillow.com/reston-va/',
    redfinUrl: 'https://www.redfin.com/city/16058/VA/Reston',
  },
  bowie_suburban_md: {
    id: 'bowie_suburban_md',
    neighborhoodName: 'Bowie & Suburban Prince George’s, MD',
    areaId: 'pg_md',
    personalityTitle: 'The Backyard Brunch Legend',
    tagline: 'Fenced sunny yards, real driveways, zero HOA stress, and room for every guest.',
    description:
      'You believe home should feel spacious, peaceful, and unmistakably yours. Bowie and leafy suburban Maryland deliver detached brick homes, generous yards, quiet streets, and easy routes to DC, Annapolis, and Baltimore.',
    vibeTraits: ['Private fenced backyards', 'Driveways & zero/low HOA', 'Detached space to spread out'],
    localSpots: 'Old Town Bowie, local farm stands, Allen Pond Park & backyard cookouts',
    typicalHomes: 'Classic brick Cape Cods, split-levels, and spacious single-family colonials',
    plateId: 'bowie_capecod',
    scene: 'sunny_deck',
    zillowUrl: 'https://www.zillow.com/bowie-md/',
    redfinUrl: 'https://www.redfin.com/city/2147/MD/Bowie',
  },
};

export const NeighborhoodQuizView: React.FC<NeighborhoodQuizViewProps> = ({
  onApplyAreaAndSearch,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [showResult, setShowResult] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  const currentQuestion = QUIZ_QUESTIONS[currentIndex];
  const answeredCount = Object.keys(selectedAnswers).length;

  const result = useMemo<NeighborhoodResult>(() => {
    const totals: Record<NeighborhoodId, number> = {
      petworth_capitol_hill: 0,
      dupont_logan: 0,
      takoma_silver_spring: 0,
      del_ray_old_town: 0,
      ballston_navy_yard: 0,
      hyattsville_arts: 0,
      reston_lake_anne: 0,
      bowie_suburban_md: 0,
    };

    QUIZ_QUESTIONS.forEach((q) => {
      const choiceId = selectedAnswers[q.id];
      const choice = q.choices.find((c) => c.id === choiceId);
      if (!choice) return;
      (Object.entries(choice.scores) as [NeighborhoodId, number][]).forEach(([nid, pts]) => {
        totals[nid] += pts;
      });
    });

    const winnerId = (Object.entries(totals) as [NeighborhoodId, number][]).sort(
      (a, b) => b[1] - a[1]
    )[0][0];

    return NEIGHBORHOOD_RESULTS[winnerId];
  }, [selectedAnswers]);

  const handleSelectChoice = (choiceId: string) => {
    const next = { ...selectedAnswers, [currentQuestion.id]: choiceId };
    setSelectedAnswers(next);

    if (currentIndex < QUIZ_QUESTIONS.length - 1) {
      setTimeout(() => {
        setCurrentIndex((prev) => Math.min(QUIZ_QUESTIONS.length - 1, prev + 1));
      }, 180);
    } else {
      setTimeout(() => {
        setShowResult(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 200);
    }
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setCurrentIndex(0);
    setShowResult(false);
    setCopiedMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyResult = async () => {
    const text = [
      `I took the DMV Neighborhood Personality Test on Your Home Buying Adventure!`,
      `My Match: ${result.neighborhoodName} — ${result.personalityTitle}`,
      `"${result.tagline}"`,
      `Vibe: ${result.vibeTraits.join(' · ')}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg('Copied your DMV neighborhood quiz result!');
      setTimeout(() => setCopiedMsg(null), 2600);
    } catch {
      setCopiedMsg('Could not copy automatically.');
      setTimeout(() => setCopiedMsg(null), 2600);
    }
  };

  if (showResult) {
    return (
      <section className="max-w-5xl mx-auto px-6 py-10 md:py-12">
        {/* Result Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-7 border-b border-[#CFC9DB]">
          <div>
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#B03656] mb-2">
              <Sparkles className="w-4 h-4" />
              Your DMV Neighborhood Personality Match
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-[#3A2B6D]">
              You got: {result.neighborhoodName}!
            </h1>
            <p className="mt-2 text-lg font-bold text-[#196F65]">
              {result.personalityTitle} — &ldquo;{result.tagline}&rdquo;
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleCopyResult}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#CE4C6D] bg-[#FFFFFF] text-sm font-bold text-[#B03656] hover:bg-[#CE4C6D] hover:text-white transition-colors whitespace-nowrap"
            >
              <Copy className="w-4 h-4" />
              Share My Result
            </button>
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#3A2B6D]/35 bg-[#FFFFFF] text-sm font-semibold text-[#3A2B6D] hover:border-[#3A2B6D] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Retake Quiz
            </button>
          </div>
        </div>

        {copiedMsg && (
          <div
            role="status"
            className="mt-6 px-5 py-3.5 rounded-xl bg-[#196F65] text-white text-sm font-semibold flex items-center gap-2"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{copiedMsg}</span>
          </div>
        )}

        {/* Result Showcase */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-4">
            <div className="p-3 rounded-2xl bg-[#EEBC8E]/30">
              <QuizSceneArt
                scene={result.scene}
                alt={`${result.neighborhoodName} storybook neighborhood illustration`}
              />
              <p className="mt-2.5 px-1 text-sm font-medium text-[#3E3757]">
                {result.neighborhoodName} · {result.personalityTitle}
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-[#FFFFFF] border border-[#CFC9DB]">
              <ArchitecturalPlate
                plateId={result.plateId}
                title={result.neighborhoodName}
                subtitle={`Architectural style you'll spot in ${result.neighborhoodName}`}
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl bg-[#EEBC8E]/22 p-6">
              <p className="text-base md:text-lg text-[#1B1633] leading-relaxed">
                {result.description}
              </p>

              <div className="mt-5 pt-5 border-t border-[#D8B692] space-y-3 text-sm">
                <div>
                  <span className="font-bold text-[#3A2B6D]">Your neighborhood vibe: </span>
                  <span className="text-[#1B1633]">{result.vibeTraits.join(' · ')}</span>
                </div>
                <div>
                  <span className="font-bold text-[#196F65]">Local spots you&apos;ll love: </span>
                  <span className="text-[#1B1633]">{result.localSpots}</span>
                </div>
                <div>
                  <span className="font-bold text-[#B03656]">Homes you&apos;ll spot here: </span>
                  <span className="text-[#1B1633]">{result.typicalHomes}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onApplyAreaAndSearch(result.areaId)}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#CE4C6D] text-white text-base font-bold hover:bg-[#B03656] transition-colors whitespace-nowrap"
              >
                Use This Area in My Search Kit
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={result.zillowUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-xl border border-[#3A2B6D]/35 bg-[#FFFFFF] text-sm font-bold text-[#3A2B6D] hover:border-[#3A2B6D] transition-colors whitespace-nowrap"
              >
                Peek on Zillow
                <ExternalLink className="w-4 h-4" />
              </a>
              <a
                href={result.redfinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-xl border border-[#217D8E]/40 bg-[#FFFFFF] text-sm font-bold text-[#217D8E] hover:border-[#217D8E] transition-colors whitespace-nowrap"
              >
                Peek on Redfin
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const activeChoiceId = selectedAnswers[currentQuestion.id];

  return (
    <section className="max-w-4xl mx-auto px-6 py-10 md:py-12">
      {/* Fun BuzzFeed-Style Quiz Header with Cute Generated Hero Thumbnail */}
      <div className="pb-6 border-b border-[#CFC9DB] grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-8">
          <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#B03656] mb-2">
            <Sparkles className="w-4 h-4" />
            DMV Neighborhood Personality Test · Question {currentIndex + 1} of {QUIZ_QUESTIONS.length}
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-[#3A2B6D]">
            Which DC, Maryland, or Virginia neighborhood matches your soul?
          </h1>

          {/* Cute Bubbly Quiz Progress Dots */}
          <div className="mt-5 flex items-center gap-2" aria-label="Quiz progress">
            {QUIZ_QUESTIONS.map((q, idx) => {
              const done = Boolean(selectedAnswers[q.id]);
              const current = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Go to question ${idx + 1}`}
                  className={`h-3 rounded-full transition-all duration-200 ${
                    current
                      ? 'w-10 bg-[#CE4C6D]'
                      : done
                        ? 'w-5 bg-[#269789]'
                        : 'w-5 bg-[#DCD6E8] hover:bg-[#3A2B6D]/40'
                  }`}
                />
              );
            })}
            <span className="ml-2 text-sm font-semibold text-[#3E3757] tabular-nums">
              {answeredCount}/{QUIZ_QUESTIONS.length} answered
            </span>
          </div>
        </div>

        <div className="md:col-span-4">
          <div className="p-2 rounded-2xl bg-[#EEBC8E]/30">
            <div className="relative w-full aspect-[16/10] overflow-hidden rounded-xl bg-[#FBF3EA]">
              <img
                src={dmvRowhouseStoopImg}
                alt="Storybook watercolor of a sunlit Washington DC brick rowhouse with cherry blossoms and coffee on the stoop"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Picture Choice Cards */}
      <div className="mt-8">
        <h2 className="font-display text-2xl font-bold text-[#3A2B6D]">
          {currentQuestion.prompt}
        </h2>
        <p className="mt-1.5 text-base text-[#3E3757]">{currentQuestion.subtitle}</p>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {currentQuestion.choices.map((choice) => {
            const selected = activeChoiceId === choice.id;
            return (
              <button
                key={choice.id}
                type="button"
                onClick={() => handleSelectChoice(choice.id)}
                className={`group text-left p-3.5 rounded-2xl border-2 transition-all duration-150 flex flex-col justify-between ${
                  selected
                    ? 'bg-[#CE4C6D]/10 border-[#CE4C6D] ring-4 ring-[#EEBC8E]/60'
                    : 'bg-[#FFFFFF] border-[#CFC9DB] hover:border-[#3A2B6D] hover:bg-[#EEBC8E]/15'
                }`}
              >
                <div>
                  <QuizSceneArt
                    scene={choice.scene}
                    alt={choice.label}
                    className="group-hover:scale-[1.01] transition-transform duration-200"
                  />
                  <span className="mt-3.5 block px-1 text-base font-bold text-[#1B1633] leading-snug">
                    {choice.label}
                  </span>
                </div>
                <span className="mt-2 block px-1 text-sm font-medium text-[#3E3757]">
                  {choice.vibeHint}
                </span>
              </button>
            );
          })}
        </div>

        {/* Navigation Footer */}
        <div className="mt-8 pt-6 border-t border-[#CFC9DB] flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#3A2B6D]/35 bg-[#FFFFFF] text-sm font-semibold text-[#3A2B6D] hover:border-[#3A2B6D] disabled:opacity-40 disabled:pointer-events-none"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>

          {answeredCount === QUIZ_QUESTIONS.length && (
            <button
              type="button"
              onClick={() => setShowResult(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#CE4C6D] text-white text-sm font-bold hover:bg-[#B03656] transition-colors"
            >
              Reveal My DMV Neighborhood
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
